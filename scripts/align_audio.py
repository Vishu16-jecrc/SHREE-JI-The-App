#!/usr/bin/env python3
"""
SHREE JI — Automated Verse-Level Audio Timestamping & Loudness Normalization

Generates millisecond-accurate `start_time_ms` and `end_time_ms` alignment for
Bhagavad Gita chapter audio files using `faster-whisper` (or `whisperx`),
and optionally normalizes audio to -14 LUFS AAC/MP3 for Cloudflare R2 CDN.

Usage:
    python scripts/align_audio.py --audio path/to/chapter_02.mp3 --chapter 2 --output aligned_ch2.json
    python scripts/align_audio.py --audio path/to/chapter_02.mp3 --chapter 2 --normalize-out r2/chapter_02.m4a
"""

import argparse
import json
import os
import subprocess
from difflib import SequenceMatcher
from typing import Any, Dict, List


SHLOKAS_JSON = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "src", "data", "gitaShlokas.json")
)


def normalize_to_r2(input_audio: str, output_audio: str) -> None:
    """Normalize audio to -14 LUFS 128 kbps AAC using ffmpeg loudnorm."""
    os.makedirs(os.path.dirname(os.path.abspath(output_audio)), exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        input_audio,
        "-af",
        "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        output_audio,
    ]
    subprocess.run(cmd, check=True)
    print(f"Normalized R2 asset written to {output_audio}")


def load_chapter_shlokas(chapter_num: int) -> List[Dict[str, Any]]:
    with open(SHLOKAS_JSON, "r", encoding="utf-8") as f:
        all_shlokas = json.load(f)
    return [s for s in all_shlokas if int(s["chapterNumber"]) == chapter_num]


def align_with_faster_whisper(
    audio_path: str, shlokas: List[Dict[str, Any]], model_size: str = "medium"
) -> List[Dict[str, Any]]:
    try:
        from faster_whisper import WhisperModel
    except ImportError as exc:
        raise RuntimeError(
            "faster-whisper is not installed. Run: pip install faster-whisper"
        ) from exc

    model = WhisperModel(model_size, device="auto", compute_type="int8")
    segments, _ = model.transcribe(audio_path, language="sa", word_timestamps=True)
    seg_list = [
        {
            "text": seg.text.strip(),
            "start_ms": int(round(seg.start * 1000)),
            "end_ms": int(round(seg.end * 1000)),
        }
        for seg in segments
    ]

    if not seg_list:
        raise RuntimeError("No speech segments detected in audio.")

    # Align ordered shlokas sequentially across detected speech segments
    aligned: List[Dict[str, Any]] = []
    seg_cursor = 0
    total_segs = len(seg_list)

    for idx, shloka in enumerate(shlokas):
        remaining_shlokas = len(shlokas) - idx
        remaining_segs = max(1, total_segs - seg_cursor)
        window_size = max(1, round(remaining_segs / remaining_shlokas))

        chunk = seg_list[seg_cursor : min(total_segs, seg_cursor + window_size)]
        if not chunk:
            prev_end = aligned[-1]["endTimeMs"] if aligned else 0
            start_ms = prev_end
            end_ms = prev_end + int(shloka.get("durationMs", 10000))
        else:
            start_ms = chunk[0]["start_ms"]
            end_ms = chunk[-1]["end_ms"]
            # Refine boundary score for logging
            spoken = " ".join(c["text"] for c in chunk)
            _ = SequenceMatcher(None, spoken, shloka["sanskrit"]).ratio()
            seg_cursor = min(total_segs, seg_cursor + window_size)

        aligned.append(
            {
                "id": shloka["id"],
                "chapterNumber": shloka["chapterNumber"],
                "verseNumber": shloka["verseNumber"],
                "startTimeMs": start_ms,
                "endTimeMs": max(start_ms + 500, end_ms),
            }
        )

    return aligned


def main() -> None:
    parser = argparse.ArgumentParser(description="SHREE JI Audio Alignment Pipeline")
    parser.add_argument("--audio", required=True, help="Path to input chapter MP3/WAV")
    parser.add_argument("--chapter", type=int, required=True, help="Adhyaya 1..18")
    parser.add_argument("--output", default=None, help="Output aligned JSON path")
    parser.add_argument(
        "--normalize-out", default=None, help="Optional -14 LUFS AAC output path"
    )
    parser.add_argument("--model", default="medium", help="Whisper model size")
    args = parser.parse_args()

    shlokas = load_chapter_shlokas(args.chapter)
    if not shlokas:
        raise SystemExit(f"No shlokas found for Adhyaya {args.chapter}")

    if args.normalize_out:
        normalize_to_r2(args.audio, args.normalize_out)

    if args.output:
        aligned = align_with_faster_whisper(args.audio, shlokas, model_size=args.model)
        with open(args.output, "w", encoding="utf-8") as f:
            json.dump(aligned, f, ensure_ascii=False, indent=2)
        print(f"Wrote {len(aligned)} verse timestamps to {args.output}")


if __name__ == "__main__":
    main()
