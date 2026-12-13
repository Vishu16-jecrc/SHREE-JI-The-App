import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  LyricsLanguageMode,
  OfflineChapterRecord,
  PlayableItem,
  PlaybackSpeed,
  ThemePreference,
} from '../data/types';
import { chapterToPlayable, getChapterByNumber } from '../api/gitaRepository';

export type RepeatMode = 'off' | 'all' | 'one';
export type PlaybackPhase = 'idle' | 'reciting' | 'meaning';
export type NarrationMode = 'teacher' | 'full_meaning' | 'chant_only';

interface AppState {
  // User Preferences
  themePreference: ThemePreference;
  languageMode: LyricsLanguageMode;
  playbackSpeed: PlaybackSpeed;
  narrationMode: NarrationMode;
  speakMeaningAfterShloka: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;

  // Library & Offline
  bookmarkedShlokas: string[];
  likedBhajans: string[];
  recentItemIds: string[];
  offlineChapters: Record<number, OfflineChapterRecord>;

  // Live Player State (non-persisted runtime)
  currentItem: PlayableItem | null;
  queue: PlayableItem[];
  queueIndex: number;
  activeLyricIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  positionMs: number;
  durationMs: number;
  isNowPlayingOpen: boolean;
  audioModeLabel: string;
  playbackPhase: PlaybackPhase;
  activeTeachingLineIndex: number;

  // Actions
  setThemePreference: (theme: ThemePreference) => void;
  setLanguageMode: (mode: LyricsLanguageMode) => void;
  setPlaybackSpeed: (speed: PlaybackSpeed) => void;
  setNarrationMode: (mode: NarrationMode) => void;
  toggleSpeakMeaningAfterShloka: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  toggleBookmarkShloka: (shlokaId: string) => void;
  toggleLikeBhajan: (bhajanId: string) => void;
  setOfflineChapterRecord: (record: OfflineChapterRecord) => void;
  clearOfflineChapter: (chapterNumber: number) => void;

  setCurrentPlayback: (params: {
    item: PlayableItem;
    queue?: PlayableItem[];
    queueIndex?: number;
    startLyricIndex?: number;
    positionMs?: number;
    autoPlay?: boolean;
  }) => void;
  setIsPlaying: (playing: boolean) => void;
  setIsBuffering: (buffering: boolean) => void;
  setPositionMs: (posMs: number) => void;
  setDurationMs: (durMs: number) => void;
  setActiveLyricIndex: (index: number) => void;
  setNowPlayingOpen: (open: boolean) => void;
  setAudioModeLabel: (label: string) => void;
  setPlaybackPhase: (phase: PlaybackPhase) => void;
  setActiveTeachingLineIndex: (lineIndex: number) => void;
}

const defaultChapter2 = getChapterByNumber(2);
const defaultInitialItem = defaultChapter2
  ? chapterToPlayable(defaultChapter2, 47)
  : null;
const defaultInitialLyricIndex = defaultInitialItem
  ? Math.max(
      0,
      defaultInitialItem.lyrics.findIndex((l) => l.id === '2.47')
    )
  : 0;
const defaultInitialPosition =
  defaultInitialItem?.lyrics[defaultInitialLyricIndex]?.startTimeMs ?? 0;

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      languageMode: 'sa_hi',
      playbackSpeed: 1,
      narrationMode: 'full_meaning',
      speakMeaningAfterShloka: true,
      isShuffled: false,
      repeatMode: 'off',

      bookmarkedShlokas: ['2.47', '18.66', '12.13'],
      likedBhajans: ['bhajan-shree-ji-kripa', 'bhajan-vrindavan-bansuri'],
      recentItemIds: ['chapter-2', 'bhajan-shree-ji-kripa', 'chapter-12'],
      offlineChapters: {},

      currentItem: defaultInitialItem,
      queue: defaultInitialItem ? [defaultInitialItem] : [],
      queueIndex: 0,
      activeLyricIndex: defaultInitialLyricIndex,
      isPlaying: false,
      isBuffering: false,
      positionMs: defaultInitialPosition,
      durationMs: defaultInitialItem?.durationMs ?? 120000,
      isNowPlayingOpen: false,
      audioModeLabel: 'Full Shloka • फिर हिन्दी अर्थ',
      playbackPhase: 'idle',
      activeTeachingLineIndex: 0,

      setThemePreference: (themePreference) => set({ themePreference }),
      setLanguageMode: (languageMode) => set({ languageMode }),
      setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
      setNarrationMode: (narrationMode) =>
        set({
          narrationMode,
          speakMeaningAfterShloka: narrationMode !== 'chant_only',
        }),
      toggleSpeakMeaningAfterShloka: () =>
        set((s) => {
          const nextBool = !s.speakMeaningAfterShloka;
          return {
            speakMeaningAfterShloka: nextBool,
            narrationMode: nextBool ? 'full_meaning' : 'chant_only',
          };
        }),
      toggleShuffle: () => set((s) => ({ isShuffled: !s.isShuffled })),
      cycleRepeatMode: () =>
        set((s) => ({
          repeatMode:
            s.repeatMode === 'off' ? 'all' : s.repeatMode === 'all' ? 'one' : 'off',
        })),

      toggleBookmarkShloka: (shlokaId) =>
        set((s) => {
          const exists = s.bookmarkedShlokas.includes(shlokaId);
          return {
            bookmarkedShlokas: exists
              ? s.bookmarkedShlokas.filter((id) => id !== shlokaId)
              : [shlokaId, ...s.bookmarkedShlokas],
          };
        }),

      toggleLikeBhajan: (bhajanId) =>
        set((s) => {
          const exists = s.likedBhajans.includes(bhajanId);
          return {
            likedBhajans: exists
              ? s.likedBhajans.filter((id) => id !== bhajanId)
              : [bhajanId, ...s.likedBhajans],
          };
        }),

      setOfflineChapterRecord: (record) =>
        set((s) => ({
          offlineChapters: {
            ...s.offlineChapters,
            [record.chapterNumber]: record,
          },
        })),

      clearOfflineChapter: (chapterNumber) =>
        set((s) => {
          const next = { ...s.offlineChapters };
          delete next[chapterNumber];
          return { offlineChapters: next };
        }),

      setCurrentPlayback: ({
        item,
        queue,
        queueIndex = 0,
        startLyricIndex = 0,
        positionMs,
        autoPlay = true,
      }) =>
        set((s) => {
          const targetLyric = item.lyrics[startLyricIndex];
          const computedPos = positionMs ?? targetLyric?.startTimeMs ?? 0;
          const nextRecent = [
            item.id,
            ...s.recentItemIds.filter((id) => id !== item.id),
          ].slice(0, 10);

          return {
            currentItem: item,
            queue: queue ?? [item],
            queueIndex,
            activeLyricIndex: startLyricIndex,
            activeTeachingLineIndex: 0,
            positionMs: computedPos,
            durationMs: item.durationMs,
            isPlaying: autoPlay,
            recentItemIds: nextRecent,
          };
        }),

      setIsPlaying: (isPlaying) => set({ isPlaying }),
      setIsBuffering: (isBuffering) => set({ isBuffering }),
      setPositionMs: (positionMs) => set({ positionMs }),
      setDurationMs: (durationMs) => set({ durationMs }),
      setActiveLyricIndex: (activeLyricIndex) => set({ activeLyricIndex }),
      setNowPlayingOpen: (isNowPlayingOpen) => set({ isNowPlayingOpen }),
      setAudioModeLabel: (audioModeLabel) => set({ audioModeLabel }),
      setPlaybackPhase: (playbackPhase) => set({ playbackPhase }),
      setActiveTeachingLineIndex: (activeTeachingLineIndex) =>
        set({ activeTeachingLineIndex }),
    }),
    {
      name: 'shree-ji-app-storage-v1',
      version: 4,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        if (version < 4 && persistedState && typeof persistedState === 'object') {
          return {
            ...(persistedState as Record<string, unknown>),
            languageMode: 'sa_hi',
            narrationMode: 'full_meaning',
            speakMeaningAfterShloka: true,
          } as AppState;
        }
        return persistedState as AppState;
      },
      partialize: (state) => ({
        themePreference: state.themePreference,
        languageMode: state.languageMode,
        playbackSpeed: state.playbackSpeed,
        narrationMode: state.narrationMode,
        speakMeaningAfterShloka: state.speakMeaningAfterShloka,
        isShuffled: state.isShuffled,
        repeatMode: state.repeatMode,
        bookmarkedShlokas: state.bookmarkedShlokas,
        likedBhajans: state.likedBhajans,
        recentItemIds: state.recentItemIds,
        offlineChapters: state.offlineChapters,
      }),
    }
  )
);
