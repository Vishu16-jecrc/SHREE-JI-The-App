import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { audioEngine } from './audioEngine';

export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) {
    return '0:00';
  }
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Subscribes to the live 250ms playback progress and resolves the active
 * Sanskrit shloka or bhajan lyric line with seek-to-verse support.
 */
export function useSyncLyrics() {
  const currentItem = useAppStore((s) => s.currentItem);
  const positionMs = useAppStore((s) => s.positionMs);
  const durationMs = useAppStore((s) => s.durationMs);
  const activeLyricIndex = useAppStore((s) => s.activeLyricIndex);
  const languageMode = useAppStore((s) => s.languageMode);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const playbackPhase = useAppStore((s) => s.playbackPhase);
  const narrationMode = useAppStore((s) => s.narrationMode);
  const activeTeachingLineIndex = useAppStore(
    (s) => s.activeTeachingLineIndex
  );
  const speakMeaningAfterShloka = useAppStore(
    (s) => s.speakMeaningAfterShloka
  );

  const lyrics = useMemo(() => currentItem?.lyrics ?? [], [currentItem]);

  const activeLine = lyrics[activeLyricIndex] ?? lyrics[0] ?? null;

  const progressRatio = useMemo(() => {
    if (!Number.isFinite(durationMs) || durationMs <= 0 || !Number.isFinite(positionMs)) {
      return 0;
    }
    return Math.min(1, Math.max(0, positionMs / durationMs));
  }, [positionMs, durationMs]);

  const seekToVerse = (index: number) => {
    void audioEngine.seekToLyricIndex(index);
  };

  return {
    lyrics,
    activeLyricIndex,
    activeLine,
    positionMs,
    durationMs,
    progressRatio,
    languageMode,
    isPlaying,
    playbackPhase,
    narrationMode,
    activeTeachingLineIndex,
    speakMeaningAfterShloka,
    seekToVerse,
  };
}
