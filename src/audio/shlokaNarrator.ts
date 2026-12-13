import * as Speech from 'expo-speech';
import { LyricsLanguageMode, PlaybackSpeed, SyncedLyricLine } from '../data/types';
import { cleanNarrationText } from './teachingLesson';

let cachedVoices: Speech.Voice[] | null = null;
let activeTimer: ReturnType<typeof setInterval> | null = null;

function clearActiveTimer(): void {
  if (activeTimer) {
    clearInterval(activeTimer);
    activeTimer = null;
  }
}

export function cleanTextForSpeech(raw: string): string {
  return cleanNarrationText(raw, false);
}

async function getVoicesSafe(): Promise<Speech.Voice[]> {
  if (cachedVoices && cachedVoices.length > 0) {
    return cachedVoices;
  }
  try {
    const voices = await Promise.race<Speech.Voice[]>([
      Speech.getAvailableVoicesAsync(),
      new Promise<Speech.Voice[]>((resolve) =>
        setTimeout(() => resolve([]), 400)
      ),
    ]);
    if (voices.length > 0) {
      cachedVoices = voices;
    }
    return voices;
  } catch {
    return [];
  }
}

async function pickVoiceForLang(
  preferredLangs: string[]
): Promise<{ language: string; voice?: string }> {
  const voices = await getVoicesSafe();
  for (const target of preferredLangs) {
    const exact = voices.find(
      (v) => v.language?.toLowerCase() === target.toLowerCase()
    );
    if (exact) {
      return { language: exact.language, voice: exact.identifier };
    }
  }
  for (const target of preferredLangs) {
    const prefix = target.split('-')[0].toLowerCase();
    const partial = voices.find((v) =>
      v.language?.toLowerCase().startsWith(prefix)
    );
    if (partial) {
      return { language: partial.language, voice: partial.identifier };
    }
  }
  return { language: preferredLangs[0] ?? 'en-US' };
}

export function stopNarrationSync(): void {
  clearActiveTimer();
  try {
    void Speech.stop();
  } catch {
    // Ignore stop errors if speech engine was idle
  }
}

export async function stopNarration(): Promise<void> {
  clearActiveTimer();
  try {
    const speaking = await Speech.isSpeakingAsync().catch(() => false);
    if (speaking) {
      await Speech.stop();
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
  } catch {
    // Ignore stop errors if speech engine was idle
  }
}

interface SpeakCallbacks {
  onStart?: () => void;
  onComplete: () => void;
  onCancel?: () => void;
}

async function speakUtterance(
  text: string,
  preferredLangs: string[],
  rate: number,
  pitch: number,
  callbacks: SpeakCallbacks
): Promise<void> {
  await stopNarration();
  const trimmed = text.trim();
  if (!trimmed) {
    callbacks.onComplete();
    return;
  }

  const { language, voice } = await pickVoiceForLang(preferredLangs);
  let settled = false;
  let started = false;
  let idleChecks = 0;
  const startedAt = Date.now();

  const finish = (kind: 'done' | 'cancel') => {
    if (settled) return;
    settled = true;
    clearActiveTimer();
    if (kind === 'done') {
      callbacks.onComplete();
    } else {
      callbacks.onCancel?.();
    }
  };

  // Watchdog guards against browsers dropping speechSynthesis onend or missing voices
  const maxWaitMs = Math.max(9000, Math.min(60000, trimmed.length * 165));
  activeTimer = setInterval(() => {
    if (settled) {
      clearActiveTimer();
      return;
    }
    const elapsed = Date.now() - startedAt;
    if (elapsed > maxWaitMs + 8000) {
      finish('done');
      return;
    }
    void Speech.isSpeakingAsync()
      .then((speaking) => {
        if (settled) return;
        if (speaking) {
          started = true;
          idleChecks = 0;
        } else if ((started && elapsed > 1200) || elapsed > 3500) {
          idleChecks += 1;
          if (idleChecks >= 2) {
            finish('done');
          }
        }
      })
      .catch(() => {
        if (!settled && elapsed > 4000) {
          finish('done');
        }
      });
  }, 1000);

  Speech.speak(trimmed, {
    language,
    voice,
    rate: Math.max(0.65, Math.min(1.5, rate)),
    pitch,
    volume: 1.0,
    useApplicationAudioSession: false,
    onStart: () => {
      started = true;
      callbacks.onStart?.();
    },
    onDone: () => finish('done'),
    onStopped: () => finish('cancel'),
    onError: () => finish('done'),
  });
}

/**
 * Classroom Teacher Step A: speaks one Sanskrit line slowly and clearly.
 */
export async function speakTeachingLine(
  sanskritLine: string,
  speed: PlaybackSpeed,
  callbacks: SpeakCallbacks
): Promise<void> {
  const cleaned = cleanNarrationText(sanskritLine, true);
  await speakUtterance(
    cleaned,
    ['hi-IN', 'sa-IN', 'en-IN'],
    0.84 * speed,
    0.96,
    callbacks
  );
}

/**
 * Classroom Teacher Step B: immediately explains that specific line in English or Hindi.
 */
export async function speakTeachingExplanation(
  explanation: string,
  languageMode: LyricsLanguageMode,
  speed: PlaybackSpeed,
  callbacks: SpeakCallbacks
): Promise<void> {
  const useHindi = languageMode === 'sa_hi';
  const cleaned = cleanNarrationText(explanation, useHindi);
  const preferredLangs = useHindi
    ? ['hi-IN', 'hi']
    : ['en-IN', 'en-US', 'en-GB'];

  await speakUtterance(
    cleaned,
    preferredLangs,
    0.92 * speed,
    0.99,
    callbacks
  );
}

export async function speakShlokaSanskrit(
  lyric: SyncedLyricLine,
  speed: PlaybackSpeed,
  callbacks: SpeakCallbacks
): Promise<void> {
  const cleaned = cleanNarrationText(lyric.sanskrit, true);
  await speakUtterance(
    cleaned,
    ['hi-IN', 'sa-IN', 'en-IN'],
    0.86 * speed,
    0.96,
    callbacks
  );
}

export async function speakShlokaMeaning(
  lyric: SyncedLyricLine,
  languageMode: LyricsLanguageMode,
  speed: PlaybackSpeed,
  callbacks: SpeakCallbacks
): Promise<void> {
  const useHindi = languageMode !== 'sa_en' && Boolean(lyric.hindi);
  const rawMeaning = useHindi ? lyric.hindi : lyric.english || lyric.hindi;
  const cleanedMeaning = cleanNarrationText(rawMeaning, useHindi);

  if (!cleanedMeaning) {
    callbacks.onComplete();
    return;
  }

  const verseRef =
    lyric.chapterNumber && lyric.verseNumber
      ? useHindi
        ? `अध्याय ${lyric.chapterNumber}, श्लोक ${lyric.verseNumber} का अर्थ। `
        : `Chapter ${lyric.chapterNumber}, Shloka ${lyric.verseNumber} meaning. `
      : '';

  const preferredLangs = useHindi
    ? ['hi-IN', 'hi']
    : ['en-IN', 'en-US', 'en-GB'];

  await speakUtterance(
    `${verseRef}${cleanedMeaning}`,
    preferredLangs,
    0.92 * speed,
    0.98,
    callbacks
  );
}
