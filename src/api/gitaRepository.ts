import gitaChaptersRaw from '../data/gitaChapters.json';
import gitaShlokasRaw from '../data/gitaShlokas.json';
import { BHAJANS_DATA } from '../data/bhajansData';
import { getHindiAudioForChapter } from '../data/gitaHindiAudio';
import { RADIO_STATIONS } from '../data/radioStations';
import {
  BhajanTrack,
  DeityType,
  GitaChapter,
  GitaShloka,
  PlayableItem,
  PraharType,
  RadioStation,
  ShatkaType,
  SyncedLyricLine,
} from '../data/types';

export const GITA_CHAPTERS: GitaChapter[] = gitaChaptersRaw as GitaChapter[];
export const GITA_SHLOKAS: GitaShloka[] = gitaShlokasRaw as GitaShloka[];

interface IndexedShloka {
  shloka: GitaShloka;
  idLower: string;
  colonId: string;
  sanskritLower: string;
  translitLower: string;
  englishLower: string;
  hindiLower: string;
}

// Pre-computed flat index for sub-15ms local search across all 701 shlokas
const SHLOKA_SEARCH_INDEX: IndexedShloka[] = GITA_SHLOKAS.map((s) => ({
  shloka: s,
  idLower: s.id.toLowerCase(),
  colonId: `${s.chapterNumber}:${s.verseNumber}`,
  sanskritLower: s.sanskrit.toLowerCase(),
  translitLower: s.transliteration.toLowerCase(),
  englishLower: s.english.toLowerCase(),
  hindiLower: s.hindi.toLowerCase(),
}));

const SHLOKAS_BY_CHAPTER = new Map<number, GitaShloka[]>();
const SHLOKA_BY_ID = new Map<string, GitaShloka>();

for (const shloka of GITA_SHLOKAS) {
  SHLOKA_BY_ID.set(shloka.id, shloka);
  const existing = SHLOKAS_BY_CHAPTER.get(shloka.chapterNumber);
  if (existing) {
    existing.push(shloka);
  } else {
    SHLOKAS_BY_CHAPTER.set(shloka.chapterNumber, [shloka]);
  }
}

export function getAllChapters(): GitaChapter[] {
  return GITA_CHAPTERS;
}

export function getChaptersByShatka(shatka: ShatkaType): GitaChapter[] {
  return GITA_CHAPTERS.filter((c) => c.shatka === shatka);
}

export function getChapterByNumber(chapterNumber: number): GitaChapter | undefined {
  return GITA_CHAPTERS.find((c) => c.chapterNumber === chapterNumber);
}

export function getShlokasForChapter(chapterNumber: number): GitaShloka[] {
  return SHLOKAS_BY_CHAPTER.get(chapterNumber) ?? [];
}

export function getShlokaById(id: string): GitaShloka | undefined {
  return SHLOKA_BY_ID.get(id);
}

export function getDailyShloka(): GitaShloka {
  // Featured iconic shloka 2.47 or rotate gently if desired; 2.47 is highlighted in spec
  return SHLOKA_BY_ID.get('2.47') ?? GITA_SHLOKAS[0];
}

export function getAllBhajans(): BhajanTrack[] {
  return BHAJANS_DATA;
}

export function getBhajansByDeity(deity: DeityType): BhajanTrack[] {
  return BHAJANS_DATA.filter((b) => b.deity === deity);
}

export function getBhajansByPrahar(prahar: PraharType): BhajanTrack[] {
  return BHAJANS_DATA.filter((b) => b.prahar === prahar);
}

export function getBhajanById(id: string): BhajanTrack | undefined {
  return BHAJANS_DATA.find((b) => b.id === id);
}

export function getAllRadioStations(): RadioStation[] {
  return RADIO_STATIONS;
}

export function getRadioById(id: string): RadioStation | undefined {
  return RADIO_STATIONS.find((r) => r.id === id);
}

export interface SearchResults {
  shlokas: GitaShloka[];
  bhajans: BhajanTrack[];
  chapters: GitaChapter[];
  elapsedMs: number;
}

export function searchLibraryLocal(rawQuery: string, limit = 40): SearchResults {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const q = rawQuery.trim().toLowerCase();

  if (!q) {
    return {
      shlokas: [],
      bhajans: [],
      chapters: [],
      elapsedMs: 0,
    };
  }

  const normalizedVerseQuery = q.replace(':', '.');
  const exactMatches: GitaShloka[] = [];
  const partialMatches: GitaShloka[] = [];

  for (let i = 0; i < SHLOKA_SEARCH_INDEX.length; i++) {
    const item = SHLOKA_SEARCH_INDEX[i];
    if (item.idLower === normalizedVerseQuery || item.colonId === q) {
      exactMatches.push(item.shloka);
      continue;
    }
    if (
      item.idLower.startsWith(normalizedVerseQuery) ||
      item.sanskritLower.includes(q) ||
      item.translitLower.includes(q) ||
      item.englishLower.includes(q) ||
      item.hindiLower.includes(q)
    ) {
      partialMatches.push(item.shloka);
      if (exactMatches.length + partialMatches.length >= limit) {
        break;
      }
    }
  }

  const chapters = GITA_CHAPTERS.filter(
    (c) =>
      String(c.chapterNumber) === q ||
      c.nameTranslation.toLowerCase().includes(q) ||
      c.nameMeaning.toLowerCase().includes(q) ||
      c.nameSanskrit.toLowerCase().includes(q) ||
      c.shatka.includes(q)
  );

  const bhajans = BHAJANS_DATA.filter(
    (b) =>
      b.title.toLowerCase().includes(q) ||
      b.sanskritTitle.toLowerCase().includes(q) ||
      b.artist.toLowerCase().includes(q) ||
      b.deity.toLowerCase().includes(q) ||
      b.prahar.toLowerCase().includes(q)
  );

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    shlokas: [...exactMatches, ...partialMatches].slice(0, limit),
    bhajans,
    chapters,
    elapsedMs: Math.max(0.1, Number((end - start).toFixed(2))),
  };
}

export function chapterLyricsFromShlokas(shlokas: GitaShloka[]): SyncedLyricLine[] {
  return shlokas.map((s) => ({
    id: s.id,
    label: `BG ${s.id} • ${s.speaker}`,
    sanskrit: s.sanskrit,
    transliteration: s.transliteration,
    english: s.english,
    hindi: s.hindi,
    startTimeMs: s.startTimeMs,
    endTimeMs: s.endTimeMs,
    verseNumber: s.verseNumber,
    chapterNumber: s.chapterNumber,
    audioUrl: s.audioUrl,
  }));
}

export function chapterToPlayable(
  chapter: GitaChapter,
  startVerseNumber = 1
): PlayableItem {
  const shlokas = getShlokasForChapter(chapter.chapterNumber);
  const targetShloka =
    shlokas.find((s) => s.verseNumber === startVerseNumber) ?? shlokas[0];

  return {
    id: `chapter-${chapter.chapterNumber}`,
    kind: 'chapter',
    title: `Adhyaya ${chapter.chapterNumber} • ${chapter.nameTranslation}`,
    subtitle: `${chapter.nameSanskrit} • ${chapter.versesCount} Shlokas`,
    artworkTitle: `अध्याय ${chapter.chapterNumber}`,
    artworkSubtitle: chapter.nameMeaning,
    gradientColors: chapter.gradientColors,
    accentColor: chapter.accentColor,
    durationMs: chapter.durationMs,
    audioUrl: targetShloka?.audioUrl,
    ambientPreset: 'tanpura',
    chapterNumber: chapter.chapterNumber,
    verseNumber: targetShloka?.verseNumber ?? 1,
    shlokaId: targetShloka?.id,
    lyrics: chapterLyricsFromShlokas(shlokas),
  };
}

export function chapterToHindiNarrationPlayable(
  chapter: GitaChapter
): PlayableItem {
  const shlokas = getShlokasForChapter(chapter.chapterNumber);
  const hindiAudio = getHindiAudioForChapter(chapter.chapterNumber);

  return {
    id: `gita-hindi-${chapter.chapterNumber}`,
    kind: 'gita_hindi',
    title: `Adhyaya ${chapter.chapterNumber} • ${chapter.nameTranslation} (Hindi Audio)`,
    subtitle: hindiAudio?.narrator ?? 'Swami Adgadanand • Yatharth Geeta',
    artworkTitle: `अध्याय ${chapter.chapterNumber}`,
    artworkSubtitle: 'हिन्दी वाचन • Human Narration',
    gradientColors: chapter.gradientColors,
    accentColor: chapter.accentColor,
    durationMs: hindiAudio?.durationMs ?? chapter.durationMs,
    audioUrl: hindiAudio?.audioUrl,
    ambientPreset: 'tanpura',
    chapterNumber: chapter.chapterNumber,
    lyrics: chapterLyricsFromShlokas(shlokas),
  };
}

export function shlokaToPlayable(shloka: GitaShloka): PlayableItem {
  const chapter = getChapterByNumber(shloka.chapterNumber);
  const allChapterShlokas = getShlokasForChapter(shloka.chapterNumber);

  return {
    id: `chapter-${shloka.chapterNumber}`,
    kind: 'shloka',
    title: `Shloka ${shloka.id} • ${chapter?.nameTranslation ?? 'Bhagavad Gita'}`,
    subtitle: `${shloka.speaker} • Adhyaya ${shloka.chapterNumber}`,
    artworkTitle: `श्लोक ${shloka.id}`,
    artworkSubtitle: chapter?.nameMeaning ?? 'Bhagavad Gita',
    gradientColors: chapter?.gradientColors ?? ['#991B1B', '#FA243C'],
    accentColor: chapter?.accentColor ?? '#FF6B81',
    durationMs: chapter?.durationMs ?? shloka.durationMs,
    audioUrl: shloka.audioUrl,
    ambientPreset: 'tanpura',
    chapterNumber: shloka.chapterNumber,
    verseNumber: shloka.verseNumber,
    shlokaId: shloka.id,
    lyrics: chapterLyricsFromShlokas(allChapterShlokas),
  };
}

export function bhajanToPlayable(bhajan: BhajanTrack): PlayableItem {
  return {
    id: bhajan.id,
    kind: 'bhajan',
    title: bhajan.title,
    subtitle: `${bhajan.artist} • ${bhajan.deity}`,
    artworkTitle: bhajan.sanskritTitle,
    artworkSubtitle: bhajan.prahar,
    gradientColors: bhajan.gradientColors,
    accentColor: bhajan.accentColor,
    durationMs: bhajan.durationMs,
    audioUrl: bhajan.audioUrl,
    ambientPreset: bhajan.ambientPreset,
    bhajanId: bhajan.id,
    lyrics: bhajan.lyrics,
  };
}

export function radioToPlayable(station: RadioStation): PlayableItem {
  return {
    id: station.id,
    kind: 'radio',
    title: station.title,
    subtitle: station.currentProgram,
    artworkTitle: '24/7 LIVE',
    artworkSubtitle: station.prahar,
    gradientColors: station.gradientColors,
    accentColor: station.accentColor,
    durationMs: 3600000,
    audioUrl: station.audioUrl,
    ambientPreset: station.ambientPreset,
    radioId: station.id,
    isLive: station.isLive,
    lyrics: station.lyrics,
  };
}
