export type ShatkaType = 'karma' | 'bhakti' | 'jnana';

export type DeityType =
  | 'Krishna'
  | 'Rama'
  | 'Shiva'
  | 'Ganesha'
  | 'Hanuman'
  | 'Devi'
  | 'Vishnu'
  | 'Surya'
  | 'Universal';

export type PraharType =
  | 'Morning Aarti'
  | 'Meditation Flutes'
  | 'Evening Kirtan'
  | 'Nidra';

export type LyricsLanguageMode = 'sa_en' | 'sa_hi' | 'sa_only';

export type ThemePreference = 'system' | 'light' | 'dark';

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;

export interface GitaChapter {
  id: string;
  chapterNumber: number;
  shatka: ShatkaType;
  nameSanskrit: string;
  nameTransliterated: string;
  nameTranslation: string;
  nameMeaning: string;
  summaryEnglish: string;
  summaryHindi: string;
  versesCount: number;
  durationMs: number;
  gradientColors: [string, string];
  accentColor: string;
  reciter: string;
}

export interface GitaShloka {
  id: string; // e.g., "2.47"
  chapterNumber: number;
  verseNumber: number;
  speaker: string;
  sanskrit: string;
  transliteration: string;
  wordMeanings: string;
  english: string;
  hindi: string;
  startTimeMs: number;
  endTimeMs: number;
  durationMs: number;
  audioUrl: string;
}

export interface SyncedLyricLine {
  id: string;
  label?: string;
  sanskrit: string;
  transliteration?: string;
  english: string;
  hindi: string;
  startTimeMs: number;
  endTimeMs: number;
  verseNumber?: number;
  chapterNumber?: number;
  audioUrl?: string;
}

export interface BhajanTrack {
  id: string;
  title: string;
  sanskritTitle: string;
  artist: string;
  deity: DeityType;
  prahar: PraharType;
  durationMs: number;
  gradientColors: [string, string];
  accentColor: string;
  ambientPreset: 'tanpura' | 'bansuri' | 'aarti' | 'kirtan';
  audioUrl?: string;
  isNewRelease?: boolean;
  collectionTag?: string;
  lyrics: SyncedLyricLine[];
}

export interface RadioStation {
  id: string;
  title: string;
  subtitle: string;
  category: '24/7 Live Kirtan' | 'Prahar Radio' | 'Dhyana & Nidra';
  prahar: PraharType;
  deity: DeityType;
  isLive: boolean;
  listenersCount: string;
  gradientColors: [string, string];
  accentColor: string;
  ambientPreset: 'tanpura' | 'bansuri' | 'aarti' | 'kirtan';
  audioUrl?: string;
  currentProgram: string;
  lyrics: SyncedLyricLine[];
}

export interface PlayableItem {
  id: string;
  kind: 'shloka' | 'chapter' | 'gita_hindi' | 'bhajan' | 'radio';
  title: string;
  subtitle: string;
  artworkTitle: string;
  artworkSubtitle: string;
  gradientColors: [string, string];
  accentColor: string;
  durationMs: number;
  audioUrl?: string;
  ambientPreset: 'tanpura' | 'bansuri' | 'aarti' | 'kirtan';
  chapterNumber?: number;
  verseNumber?: number;
  shlokaId?: string;
  bhajanId?: string;
  radioId?: string;
  isLive?: boolean;
  lyrics: SyncedLyricLine[];
}

export interface OfflineChapterRecord {
  chapterNumber: number;
  status: 'idle' | 'downloading' | 'downloaded' | 'error';
  progress: number; // 0 to 1
  downloadedBytes: number;
  totalFiles: number;
  cachedFiles: number;
  localAudioDir?: string;
  updatedAt: number;
}
