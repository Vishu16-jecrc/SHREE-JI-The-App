import { AudioPlayer, AudioSource, createAudioPlayer, preload } from 'expo-audio';
import { Platform } from 'react-native';
import { getLocalVerseAudioUri } from '../api/offlineManager';
import { getHindiVerseAudioAsset } from '../data/gitaHindiVerseAssets';
import { PlayableItem, PlaybackSpeed } from '../data/types';
import {
  NarrationMode,
  PlaybackPhase,
  useAppStore,
} from '../store/useAppStore';
import {
  setupPlayer,
  setupPlayerSync,
  syncLockScreenMetadata,
} from './setupPlayer';
import {
  speakShlokaMeaning,
  speakShlokaSanskrit,
  speakTeachingExplanation,
  speakTeachingLine,
  stopNarrationSync,
} from './shlokaNarrator';
import { buildTeachingLines, pickExplanationForMode } from './teachingLesson';

const AMBIENT_ASSETS: Record<PlayableItem['ambientPreset'], number> = {
  tanpura: require('../../assets/audio/tanpura_sacred.wav'),
  bansuri: require('../../assets/audio/bansuri_flute.wav'),
  aarti: require('../../assets/audio/temple_aarti.wav'),
  kirtan: require('../../assets/audio/kirtan_meditation.wav'),
};

const LOAD_TIMEOUT_MS = 12000;

class ShreeJiAudioEngine {
  private mainPlayer: AudioPlayer | null = null;
  private dronePlayer: AudioPlayer | null = null;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private usingAmbientFallback = false;
  private usingMeaningAudioFile = false;
  private lastTickAt = 0;
  private loadGeneration = 0;
  private recitationFinishedForGen = -1;
  private meaningFinishedForGen = -1;
  private verseLoadStartedAt = 0;
  private pendingSeekRatio: number | null = null;
  private pausedFromPhase: PlaybackPhase | null = null;
  private hasLoadedOnce = false;
  private loadedSourceKey: string | null = null;
  private isReplacingSource = false;

  private safeSeek(seconds: number): void {
    if (!this.mainPlayer || !Number.isFinite(seconds) || seconds < 0) {
      return;
    }
    const dur = this.mainPlayer.duration;
    const bounded =
      Number.isFinite(dur) && dur > 0
        ? Math.max(0, Math.min(Math.max(0, dur - 0.05), seconds))
        : seconds;
    if (Number.isFinite(bounded)) {
      void this.mainPlayer.seekTo(bounded);
    }
  }

  private getSourceKey(source: AudioSource): string | null {
    if (typeof source === 'object' && source !== null && 'uri' in source) {
      return typeof source.uri === 'string' ? source.uri : null;
    }
    return null;
  }

  private ensurePlayers(): void {
    if (!this.mainPlayer) {
      this.mainPlayer = createAudioPlayer(null, {
        updateInterval: 250,
        keepAudioSessionActive: true,
      });
      this.mainPlayer.addListener('playbackStatusUpdate', (status) => {
        const store = useAppStore.getState();
        if (status.isBuffering !== store.isBuffering) {
          store.setIsBuffering(status.isBuffering);
        }
        if (status.error) {
          if (store.playbackPhase === 'meaning' && this.usingMeaningAudioFile) {
            this.fallbackMeaningToSpeech(this.loadGeneration);
            return;
          }
          if (!this.usingAmbientFallback) {
            this.fallbackToAmbientLoop(this.loadGeneration);
          } else {
            // Do not silently abort if ambient HTMLAudio had a transient error; keep TTS/clock alive
            store.setIsBuffering(false);
          }
          return;
        }
        if (status.mediaServicesDidReset && store.isPlaying && store.currentItem) {
          void this.loadAndPlayActiveLyric(
            store.currentItem,
            store.activeLyricIndex,
            true,
            store.positionMs
          );
          return;
        }
        if (
          !this.isReplacingSource &&
          !this.usingAmbientFallback &&
          store.narrationMode !== 'teacher'
        ) {
          if (
            !status.playing &&
            store.isPlaying &&
            !status.didJustFinish &&
            !status.isBuffering &&
            status.isLoaded
          ) {
            this.pausedFromPhase =
              store.playbackPhase === 'meaning' ? 'meaning' : 'reciting';
            store.setIsPlaying(false);
            store.setPlaybackPhase('idle');
            this.stopClock();
          } else if (status.playing && !store.isPlaying && this.hasLoadedOnce) {
            this.pausedFromPhase = null;
            store.setIsPlaying(true);
            store.setPlaybackPhase(
              this.usingMeaningAudioFile ? 'meaning' : 'reciting'
            );
            this.startClock();
          }
        }
        if (
          status.didJustFinish &&
          !this.usingAmbientFallback &&
          store.narrationMode !== 'teacher'
        ) {
          if (store.playbackPhase === 'reciting') {
            void this.handleRecitationFinished(this.loadGeneration);
          } else if (
            store.playbackPhase === 'meaning' &&
            this.usingMeaningAudioFile
          ) {
            void this.handleMeaningFinished(this.loadGeneration);
          } else if (store.currentItem?.kind !== 'radio') {
            void this.advanceAfterVerse(this.loadGeneration);
          }
        }
      });
    }
  }

  private startClock(): void {
    this.stopClock();
    this.lastTickAt = Date.now();
    this.tickInterval = setInterval(() => {
      const now = Date.now();
      const deltaMs = Math.max(50, now - this.lastTickAt);
      this.lastTickAt = now;
      this.syncProgressTick(deltaMs);
    }, 250);
  }

  private stopClock(): void {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  private syncProgressTick(deltaMs: number): void {
    const store = useAppStore.getState();
    const {
      currentItem,
      isPlaying,
      playbackSpeed,
      activeLyricIndex,
      playbackPhase,
      narrationMode,
    } = store;
    if (!currentItem || !isPlaying) {
      return;
    }

    const activeLyric = currentItem.lyrics[activeLyricIndex];
    const isVerse = currentItem.kind === 'chapter' || currentItem.kind === 'shloka';

    // Teacher Mode drives timeline progress step-by-step per taught line
    if (narrationMode === 'teacher' && currentItem.lyrics.length > 0) {
      return;
    }

    if (
      playbackPhase === 'meaning' &&
      activeLyric &&
      !this.usingMeaningAudioFile
    ) {
      return;
    }

    if (!this.usingAmbientFallback && this.mainPlayer) {
      const dur = this.mainPlayer.duration;
      const cur = this.mainPlayer.currentTime;
      const isReady =
        this.mainPlayer.isLoaded && Number.isFinite(dur) && dur > 0;

      if (!isReady) {
        if (!store.isBuffering) {
          store.setIsBuffering(true);
        }
        if (
          this.verseLoadStartedAt > 0 &&
          Date.now() - this.verseLoadStartedAt > LOAD_TIMEOUT_MS
        ) {
          if (playbackPhase === 'meaning' && this.usingMeaningAudioFile) {
            this.fallbackMeaningToSpeech(this.loadGeneration);
          } else {
            this.fallbackToAmbientLoop(this.loadGeneration);
          }
        }
        return;
      }

      if (store.isBuffering) {
        store.setIsBuffering(false);
      }
      if (this.verseLoadStartedAt > 0) {
        this.verseLoadStartedAt = 0;
      }

      if (this.pendingSeekRatio !== null) {
        const targetSec = Math.max(
          0,
          Math.min(Math.max(0, dur - 0.1), this.pendingSeekRatio * dur)
        );
        this.pendingSeekRatio = null;
        this.safeSeek(targetSec);
      }

      const safeCur = Number.isFinite(cur) ? Math.max(0, cur) : 0;

      if (isVerse && activeLyric) {
        if (playbackPhase === 'meaning' && this.usingMeaningAudioFile) {
          store.setPositionMs(activeLyric.endTimeMs);
          const ended =
            Boolean(this.mainPlayer.currentStatus?.didJustFinish) ||
            (!this.mainPlayer.loop && safeCur >= dur - 0.12);
          if (ended) {
            void this.handleMeaningFinished(this.loadGeneration);
          }
          return;
        }

        const ratio = Math.min(1, Math.max(0, safeCur / dur));
        const verseSpan = Math.max(
          1,
          activeLyric.endTimeMs - activeLyric.startTimeMs
        );
        const mappedMs = activeLyric.startTimeMs + Math.round(ratio * verseSpan);
        store.setPositionMs(mappedMs);

        const ended =
          Boolean(this.mainPlayer.currentStatus?.didJustFinish) ||
          (!this.mainPlayer.loop && safeCur >= dur - 0.12);

        if (ended && playbackPhase === 'reciting') {
          void this.handleRecitationFinished(this.loadGeneration);
        }
        return;
      }

      const realDurMs = Math.round(dur * 1000);
      const realPosMs = Math.round(safeCur * 1000);

      if (
        (currentItem.kind === 'bhajan' || currentItem.kind === 'gita_hindi') &&
        realDurMs > 0 &&
        Math.abs(store.durationMs - realDurMs) > 500
      ) {
        store.setDurationMs(realDurMs);
      }

      store.setPositionMs(realPosMs);

      if (currentItem.lyrics.length > 0) {
        const lyricSpanMs =
          currentItem.lyrics[currentItem.lyrics.length - 1]?.endTimeMs ??
          realDurMs;
        const mappedPos =
          realDurMs > 0 && lyricSpanMs > 0
            ? Math.round((realPosMs / realDurMs) * lyricSpanMs)
            : realPosMs;
        this.updateActiveLyricFromPosition(currentItem, mappedPos);
      }

      const ended =
        Boolean(this.mainPlayer.currentStatus?.didJustFinish) ||
        (!this.mainPlayer.loop && safeCur >= dur - 0.15);

      if (ended) {
        if (playbackPhase === 'reciting') {
          void this.handleRecitationFinished(this.loadGeneration);
        } else {
          void this.advanceAfterVerse(this.loadGeneration);
        }
      }
      return;
    }

    const nextPos = store.positionMs + Math.round(deltaMs * playbackSpeed);
    if (currentItem.kind === 'radio') {
      const loopSpan = Math.max(
        30000,
        currentItem.lyrics[currentItem.lyrics.length - 1]?.endTimeMs ?? 90000
      );
      const wrapped = nextPos % loopSpan;
      store.setPositionMs(wrapped);
      this.updateActiveLyricFromPosition(currentItem, wrapped);
      return;
    }

    if (isVerse) {
      if (activeLyric && nextPos >= activeLyric.endTimeMs) {
        void this.handleRecitationFinished(this.loadGeneration);
        return;
      }
      store.setPositionMs(nextPos);
      return;
    }

    // Bhajan in full_meaning or chant_only mode
    if (currentItem.kind === 'bhajan') {
      if (
        store.narrationMode === 'full_meaning' &&
        activeLyric &&
        nextPos >= activeLyric.endTimeMs
      ) {
        void this.handleRecitationFinished(this.loadGeneration);
        return;
      }
      if (nextPos >= currentItem.durationMs) {
        void this.advanceAfterVerse(this.loadGeneration);
        return;
      }
      store.setPositionMs(nextPos);
      this.updateActiveLyricFromPosition(currentItem, nextPos);
      return;
    }

    if (nextPos >= currentItem.durationMs) {
      void this.advanceAfterVerse(this.loadGeneration);
      return;
    }

    store.setPositionMs(nextPos);
    this.updateActiveLyricFromPosition(currentItem, nextPos);
  }

  private updateActiveLyricFromPosition(item: PlayableItem, posMs: number): void {
    const idx = item.lyrics.findIndex(
      (line) => posMs >= line.startTimeMs && posMs < line.endTimeMs
    );
    if (idx !== -1 && idx !== useAppStore.getState().activeLyricIndex) {
      useAppStore.getState().setActiveLyricIndex(idx);
    }
  }

  private fallbackToAmbientLoop(generation: number): void {
    if (generation !== this.loadGeneration) return;
    const store = useAppStore.getState();
    const item = store.currentItem;
    if (!item || this.usingAmbientFallback || !this.mainPlayer) {
      return;
    }
    this.usingAmbientFallback = true;
    this.loadedSourceKey = null;
    this.pendingSeekRatio = null;
    store.setIsBuffering(false);

    const activeLine = item.lyrics[store.activeLyricIndex];
    const hasSpokenFallback =
      Boolean(activeLine) && store.narrationMode !== 'chant_only';

    const asset = AMBIENT_ASSETS[item.ambientPreset] ?? AMBIENT_ASSETS.tanpura;
    this.mainPlayer.replace(asset);
    this.mainPlayer.loop = true;
    this.mainPlayer.volume = hasSpokenFallback ? 0.25 : 0.88;

    if (store.isPlaying) {
      this.mainPlayer.play();
      if (hasSpokenFallback && activeLine) {
        store.setPlaybackPhase('reciting');
        store.setAudioModeLabel('Speaking Sanskrit / Sacred Verse');
        void speakShlokaSanskrit(activeLine, store.playbackSpeed, {
          onComplete: () => {
            if (
              generation === this.loadGeneration &&
              useAppStore.getState().isPlaying
            ) {
              void this.handleRecitationFinished(generation);
            }
          },
        });
      } else {
        store.setAudioModeLabel('Sacred Temple Instrumental');
      }
    }
  }

  private resolveSourceSync(
    item: PlayableItem,
    lyricIndex: number
  ): { source: AudioSource; isAmbient: boolean; label: string } {
    const lyric = item.lyrics[lyricIndex];
    if (
      (item.kind === 'chapter' || item.kind === 'shloka') &&
      lyric?.audioUrl
    ) {
      return {
        source: { uri: lyric.audioUrl },
        isAmbient: false,
        label: 'Reciting Full Shloka (Sanskrit)',
      };
    }

    if (item.audioUrl) {
      return {
        source: { uri: item.audioUrl },
        isAmbient: false,
        label:
          item.kind === 'radio'
            ? 'Original Sacred Broadcast'
            : item.kind === 'gita_hindi'
            ? 'Human Hindi Narration (Archive.org)'
            : 'Original Bhajan Recording',
      };
    }

    return {
      source: AMBIENT_ASSETS[item.ambientPreset] ?? AMBIENT_ASSETS.tanpura,
      isAmbient: true,
      label:
        item.kind === 'radio'
          ? '24/7 Live Devotional Resonance'
          : 'Sacred Temple Music',
    };
  }

  private async resolveSourceForLyric(
    item: PlayableItem,
    lyricIndex: number
  ): Promise<{ source: AudioSource; isAmbient: boolean; label: string }> {
    const lyric = item.lyrics[lyricIndex];
    if (
      (item.kind === 'chapter' || item.kind === 'shloka') &&
      lyric?.chapterNumber &&
      lyric?.verseNumber &&
      Platform.OS !== 'web'
    ) {
      const localUri = await getLocalVerseAudioUri(
        lyric.chapterNumber,
        lyric.verseNumber
      );
      if (localUri) {
        return {
          source: { uri: localUri },
          isAmbient: false,
          label: 'Original Sanskrit (Offline)',
        };
      }
    }

    return this.resolveSourceSync(item, lyricIndex);
  }

  public async playItem(
    item: PlayableItem,
    options?: {
      queue?: PlayableItem[];
      queueIndex?: number;
      startLyricIndex?: number;
      startLineIndex?: number;
    }
  ): Promise<void> {
    // Keep Web audio play synchronous inside user gesture before any await
    setupPlayerSync();
    this.ensurePlayers();
    stopNarrationSync();
    this.pausedFromPhase = null;
    this.pendingSeekRatio = null;

    const startLyricIndex = options?.startLyricIndex ?? 0;
    const startLineIndex = options?.startLineIndex ?? 0;
    const store = useAppStore.getState();

    store.setCurrentPlayback({
      item,
      queue: options?.queue ?? [item],
      queueIndex: options?.queueIndex ?? 0,
      startLyricIndex,
      autoPlay: true,
    });
    store.setActiveTeachingLineIndex(startLineIndex);

    await this.loadAndPlayActiveLyric(
      item,
      startLyricIndex,
      true,
      undefined,
      startLineIndex
    );
  }

  public async teachFromLine(
    lyricIndex: number,
    lineIndex: number
  ): Promise<void> {
    const store = useAppStore.getState();
    const item = store.currentItem;
    if (!item || lyricIndex < 0 || lyricIndex >= item.lyrics.length) {
      return;
    }
    setupPlayerSync();
    this.ensurePlayers();
    stopNarrationSync();
    store.setNarrationMode('teacher');
    store.setIsPlaying(true);
    store.setActiveLyricIndex(lyricIndex);
    store.setActiveTeachingLineIndex(lineIndex);
    await this.loadAndPlayActiveLyric(item, lyricIndex, true, undefined, lineIndex);
  }

  public async setNarrationMode(mode: NarrationMode): Promise<void> {
    const store = useAppStore.getState();
    store.setNarrationMode(mode);
    const item = store.currentItem;
    if (!item) return;

    if (store.isPlaying) {
      await this.loadAndPlayActiveLyric(
        item,
        store.activeLyricIndex,
        true,
        undefined,
        0
      );
    }
  }

  public async playShlokaMeaningOnly(
    item: PlayableItem,
    lyricIndex = 0
  ): Promise<void> {
    setupPlayerSync();
    this.ensurePlayers();
    stopNarrationSync();
    this.pausedFromPhase = null;
    this.pendingSeekRatio = null;
    this.usingMeaningAudioFile = false;
    this.hasLoadedOnce = true;

    const generation = ++this.loadGeneration;
    this.recitationFinishedForGen = generation;
    this.meaningFinishedForGen = -1;

    const store = useAppStore.getState();
    store.setCurrentPlayback({
      item,
      queue: [item],
      queueIndex: 0,
      startLyricIndex: lyricIndex,
      autoPlay: true,
    });
    store.setActiveTeachingLineIndex(0);

    await this.startMeaningPhase(item, lyricIndex, generation);
    this.startClock();
  }

  public async speakCurrentMeaningNow(): Promise<void> {
    const store = useAppStore.getState();
    const item = store.currentItem;
    if (!item) return;

    setupPlayerSync();
    this.ensurePlayers();
    stopNarrationSync();
    const generation = ++this.loadGeneration;
    this.recitationFinishedForGen = generation;
    this.pausedFromPhase = null;
    store.setIsPlaying(true);

    if (store.narrationMode === 'teacher') {
      const lyric = item.lyrics[store.activeLyricIndex];
      if (!lyric) return;
      const lines = buildTeachingLines(lyric);
      const lineIdx = Math.min(
        Math.max(0, store.activeTeachingLineIndex),
        Math.max(0, lines.length - 1)
      );
      await this.runTeacherExplainStep(
        item,
        store.activeLyricIndex,
        lines,
        lineIdx,
        generation
      );
      return;
    }

    this.mainPlayer?.pause();
    await this.startMeaningPhase(item, store.activeLyricIndex, generation);
    this.startClock();
  }

  private async loadAndPlayActiveLyric(
    item: PlayableItem,
    lyricIndex: number,
    shouldPlay: boolean,
    preservePositionMs?: number,
    startLineIndex = 0
  ): Promise<void> {
    const generation = ++this.loadGeneration;
    this.recitationFinishedForGen = -1;
    this.meaningFinishedForGen = -1;
    this.usingMeaningAudioFile = false;
    this.verseLoadStartedAt = Date.now();
    this.hasLoadedOnce = true;
    this.ensurePlayers();
    stopNarrationSync();
    const store = useAppStore.getState();

    const isVerse = item.kind === 'chapter' || item.kind === 'shloka';
    const hasLyrics = item.lyrics.length > 0;
    store.setActiveLyricIndex(lyricIndex);
    store.setActiveTeachingLineIndex(startLineIndex);

    const startLine = item.lyrics[lyricIndex];
    if (startLine) {
      const targetPos =
        preservePositionMs !== undefined && Number.isFinite(preservePositionMs)
          ? preservePositionMs
          : startLine.startTimeMs;
      store.setPositionMs(targetPos);
    }

    // Teacher Mode: works for both Gita Shlokas and Bhajans/Radio!
    // Plays the matching temple/bhajan instrument softly underneath and teaches line-by-line.
    if (hasLyrics && store.narrationMode === 'teacher' && item.kind !== 'gita_hindi') {
      this.usingAmbientFallback = true;
      store.setIsBuffering(false);
      this.stopClock();

      const bgAsset =
        startLine?.audioUrl
          ? { uri: startLine.audioUrl }
          : item.audioUrl
          ? { uri: item.audioUrl }
          : AMBIENT_ASSETS[item.ambientPreset] ?? AMBIENT_ASSETS.tanpura;

      if (!shouldPlay) {
        this.mainPlayer?.pause();
        this.dronePlayer?.pause();
        store.setPlaybackPhase('idle');
        store.setAudioModeLabel('Teacher Mode • Line by Line');
        return;
      }

      if (this.mainPlayer) {
        this.mainPlayer.pause();
        this.loadedSourceKey = this.getSourceKey(bgAsset);
        this.mainPlayer.replace(bgAsset);
        this.mainPlayer.loop = true;
        this.mainPlayer.volume = item.kind === 'bhajan' || item.kind === 'radio' ? 0.24 : 0.14;
        this.mainPlayer.play();
      }
      this.dronePlayer?.pause();

      syncLockScreenMetadata(this.mainPlayer, item, startLine?.label);
      await this.runTeacherReciteStep(
        item,
        lyricIndex,
        startLineIndex,
        generation
      );
      return;
    }

    // Synchronously play local fallback only when no real audioUrl exists
    if (!isVerse && !item.audioUrl) {
      const asset = AMBIENT_ASSETS[item.ambientPreset] ?? AMBIENT_ASSETS.tanpura;
      this.usingAmbientFallback = true;
      this.loadedSourceKey = null;
      store.setIsBuffering(false);
      store.setPlaybackPhase(shouldPlay ? 'reciting' : 'idle');
      store.setAudioModeLabel(
        item.kind === 'radio'
          ? '24/7 Live Devotional Stream'
          : 'Sacred Bhajan Instrumental'
      );

      if (this.mainPlayer) {
        this.mainPlayer.pause();
        this.mainPlayer.replace(asset);
        this.mainPlayer.loop = true;
        this.mainPlayer.volume =
          store.narrationMode === 'full_meaning' ? 0.36 : 0.9;
        this.mainPlayer.setPlaybackRate(store.playbackSpeed);
        if (shouldPlay) {
          this.mainPlayer.play();
          this.dronePlayer?.pause();
          this.startClock();
          if (store.narrationMode === 'full_meaning' && startLine) {
            void speakShlokaSanskrit(startLine, store.playbackSpeed, {
              onComplete: () => {
                if (
                  generation === this.loadGeneration &&
                  useAppStore.getState().isPlaying
                ) {
                  void this.handleRecitationFinished(generation);
                }
              },
            });
          }
        } else {
          this.mainPlayer.pause();
          this.stopClock();
        }
        syncLockScreenMetadata(this.mainPlayer, item, startLine?.label);
      }
      return;
    }

    let resolved: { source: AudioSource; isAmbient: boolean; label: string };
    if (Platform.OS === 'web') {
      resolved = this.resolveSourceSync(item, lyricIndex);
    } else {
      await setupPlayer();
      resolved = await this.resolveSourceForLyric(item, lyricIndex);
    }

    if (generation !== this.loadGeneration || !this.mainPlayer) {
      return;
    }

    this.usingAmbientFallback = resolved.isAmbient;
    this.loadedSourceKey = this.getSourceKey(resolved.source);
    store.setPlaybackPhase(shouldPlay ? 'reciting' : 'idle');
    store.setAudioModeLabel(resolved.label);

    if (
      startLine &&
      isVerse &&
      preservePositionMs !== undefined &&
      preservePositionMs > startLine.startTimeMs + 250
    ) {
      const span = Math.max(1, startLine.endTimeMs - startLine.startTimeMs);
      this.pendingSeekRatio = Math.min(
        0.98,
        Math.max(0, (preservePositionMs - startLine.startTimeMs) / span)
      );
    } else if (!isVerse && preservePositionMs !== undefined && preservePositionMs > 250) {
      const totalDur = Math.max(1, store.durationMs || item.durationMs);
      this.pendingSeekRatio = Math.min(0.98, Math.max(0, preservePositionMs / totalDur));
    } else {
      this.pendingSeekRatio = null;
    }

    try {
      this.isReplacingSource = true;
      this.mainPlayer.pause();
      this.mainPlayer.replace(resolved.source);
      this.mainPlayer.loop = resolved.isAmbient || item.kind === 'radio';
      this.mainPlayer.volume = 1.0;
      this.mainPlayer.setPlaybackRate(store.playbackSpeed);
      this.dronePlayer?.pause();

      if (shouldPlay) {
        this.mainPlayer.play();
        this.startClock();
      } else {
        this.mainPlayer.pause();
        this.stopClock();
      }

      syncLockScreenMetadata(this.mainPlayer, item, startLine?.label);

      if (Platform.OS !== 'web' && shouldPlay && isVerse) {
        const nextLine = item.lyrics[lyricIndex + 1];
        if (nextLine?.audioUrl) {
          void preload(
            { uri: nextLine.audioUrl },
            { preferredForwardBufferDuration: 15 }
          ).catch(() => {});
        }
      }
    } catch {
      this.fallbackToAmbientLoop(generation);
      if (shouldPlay) {
        this.startClock();
      }
    } finally {
      this.isReplacingSource = false;
    }
  }

  private async runTeacherReciteStep(
    item: PlayableItem,
    lyricIndex: number,
    lineIndex: number,
    generation: number
  ): Promise<void> {
    if (generation !== this.loadGeneration) return;
    const store = useAppStore.getState();
    const lyric = item.lyrics[lyricIndex];
    if (!lyric || !store.isPlaying) return;

    const lines = buildTeachingLines(lyric);
    if (lineIndex >= lines.length) {
      await this.advanceAfterVerse(generation);
      return;
    }

    const line = lines[lineIndex];
    const verseSpan = Math.max(1, lyric.endTimeMs - lyric.startTimeMs);
    const sliceStart =
      lyric.startTimeMs + Math.round((lineIndex / lines.length) * verseSpan);

    store.setActiveTeachingLineIndex(lineIndex);
    store.setPlaybackPhase('reciting');
    store.setPositionMs(sliceStart);
    store.setAudioModeLabel(
      line.isSpeakerIntro
        ? 'Teacher Introducing Speaker'
        : `Teacher Speaking Line ${lineIndex + 1} of ${lines.length}`
    );

    if (this.mainPlayer) {
      this.mainPlayer.volume = item.kind === 'bhajan' || item.kind === 'radio' ? 0.3 : 0.16;
    }

    await speakTeachingLine(line.sanskritLine, store.playbackSpeed, {
      onComplete: () => {
        if (
          generation === this.loadGeneration &&
          useAppStore.getState().isPlaying
        ) {
          void this.runTeacherExplainStep(
            item,
            lyricIndex,
            lines,
            lineIndex,
            generation
          );
        }
      },
    });
  }

  private async runTeacherExplainStep(
    item: PlayableItem,
    lyricIndex: number,
    lines: ReturnType<typeof buildTeachingLines>,
    lineIndex: number,
    generation: number
  ): Promise<void> {
    if (generation !== this.loadGeneration) return;
    const store = useAppStore.getState();
    const lyric = item.lyrics[lyricIndex];
    const line = lines[lineIndex];
    if (!lyric || !line || !store.isPlaying) {
      await this.advanceAfterVerse(generation);
      return;
    }

    const verseSpan = Math.max(1, lyric.endTimeMs - lyric.startTimeMs);
    const sliceMid =
      lyric.startTimeMs +
      Math.round(((lineIndex + 0.55) / lines.length) * verseSpan);

    const useHindi = store.languageMode === 'sa_hi';
    store.setActiveTeachingLineIndex(lineIndex);
    store.setPlaybackPhase('meaning');
    store.setPositionMs(sliceMid);
    store.setAudioModeLabel(
      useHindi
        ? `शिक्षक भावार्थ • पंक्ति ${lineIndex + 1}/${lines.length}`
        : `Teacher Explaining Line ${lineIndex + 1} of ${lines.length}`
    );

    if (this.mainPlayer) {
      this.mainPlayer.volume = item.kind === 'bhajan' || item.kind === 'radio' ? 0.22 : 0.12;
    }

    const explanation = pickExplanationForMode(line, store.languageMode);

    await speakTeachingExplanation(
      explanation,
      store.languageMode,
      store.playbackSpeed,
      {
        onComplete: () => {
          if (
            generation !== this.loadGeneration ||
            !useAppStore.getState().isPlaying
          ) {
            return;
          }
          if (lineIndex + 1 < lines.length) {
            void this.runTeacherReciteStep(
              item,
              lyricIndex,
              lineIndex + 1,
              generation
            );
          } else {
            store.setPositionMs(lyric.endTimeMs);
            void this.advanceAfterVerse(generation);
          }
        },
      }
    );
  }

  private async handleRecitationFinished(generation: number): Promise<void> {
    if (
      generation !== this.loadGeneration ||
      this.recitationFinishedForGen === generation
    ) {
      return;
    }
    this.recitationFinishedForGen = generation;

    const store = useAppStore.getState();
    const {
      currentItem,
      activeLyricIndex,
      narrationMode,
      speakMeaningAfterShloka,
      isPlaying,
    } = store;

    if (!currentItem || !isPlaying) return;

    const activeLine = currentItem.lyrics[activeLyricIndex];
    const isVerse =
      currentItem.kind === 'chapter' || currentItem.kind === 'shloka';

    if (
      isVerse &&
      narrationMode !== 'chant_only' &&
      speakMeaningAfterShloka &&
      activeLine
    ) {
      await this.startMeaningPhase(currentItem, activeLyricIndex, generation);
      return;
    }

    await this.advanceAfterVerse(generation);
  }

  private async handleMeaningFinished(generation: number): Promise<void> {
    if (
      generation !== this.loadGeneration ||
      this.meaningFinishedForGen === generation
    ) {
      return;
    }
    this.meaningFinishedForGen = generation;
    this.usingMeaningAudioFile = false;
    await this.advanceAfterVerse(generation);
  }

  private fallbackMeaningToSpeech(generation: number): void {
    if (generation !== this.loadGeneration) return;
    const store = useAppStore.getState();
    const item = store.currentItem;
    const activeLine = item?.lyrics[store.activeLyricIndex];
    this.usingMeaningAudioFile = false;
    if (!item || !activeLine || !store.isPlaying) {
      return;
    }

    this.mainPlayer?.pause();
    this.dronePlayer?.pause();
    const useHindi = store.languageMode !== 'sa_en' && Boolean(activeLine.hindi);
    store.setIsBuffering(false);
    store.setAudioModeLabel(
      useHindi
        ? 'हिन्दी अर्थ • Hindi Meaning'
        : 'Telling Meaning (English)'
    );

    void speakShlokaMeaning(
      activeLine,
      store.languageMode,
      store.playbackSpeed,
      {
        onComplete: () => {
          if (
            generation === this.loadGeneration &&
            useAppStore.getState().isPlaying
          ) {
            void this.handleMeaningFinished(generation);
          }
        },
      }
    );
  }

  private async startMeaningPhase(
    item: PlayableItem,
    lyricIndex: number,
    generation: number
  ): Promise<void> {
    if (generation !== this.loadGeneration) return;
    const store = useAppStore.getState();
    const activeLine = item.lyrics[lyricIndex];
    if (!activeLine) {
      await this.advanceAfterVerse(generation);
      return;
    }

    const useHindi = store.languageMode !== 'sa_en' && Boolean(activeLine.hindi);
    const hindiAsset =
      useHindi && (item.kind === 'chapter' || item.kind === 'shloka')
        ? getHindiVerseAudioAsset(activeLine.id)
        : undefined;

    this.meaningFinishedForGen = -1;
    store.setPlaybackPhase('meaning');
    store.setPositionMs(activeLine.endTimeMs);

    if (hindiAsset && this.mainPlayer) {
      stopNarrationSync();
      this.usingMeaningAudioFile = true;
      this.usingAmbientFallback = false;
      this.pendingSeekRatio = null;
      this.verseLoadStartedAt = Date.now();
      this.loadedSourceKey = `gita-hi:${activeLine.id}`;
      store.setIsBuffering(false);
      store.setAudioModeLabel(
        `हिन्दी अर्थ • Shloka ${activeLine.id} Narration`
      );
      this.dronePlayer?.pause();

      try {
        this.isReplacingSource = true;
        this.mainPlayer.pause();
        this.mainPlayer.replace(hindiAsset);
        this.mainPlayer.loop = false;
        this.mainPlayer.volume = 1.0;
        this.mainPlayer.setPlaybackRate(store.playbackSpeed);
        this.mainPlayer.play();
        syncLockScreenMetadata(
          this.mainPlayer,
          item,
          `${activeLine.label ?? `BG ${activeLine.id}`} (हिन्दी)`
        );
        return;
      } catch {
        this.usingMeaningAudioFile = false;
      } finally {
        this.isReplacingSource = false;
      }
    }

    this.usingMeaningAudioFile = false;
    if (item.kind === 'bhajan' || item.kind === 'radio') {
      if (this.mainPlayer) {
        this.mainPlayer.volume = 0.22;
      }
    } else {
      this.mainPlayer?.pause();
    }
    this.dronePlayer?.pause();

    store.setIsBuffering(false);
    store.setAudioModeLabel(
      useHindi
        ? 'हिन्दी अर्थ • Hindi Meaning'
        : 'Telling Meaning (English)'
    );

    await speakShlokaMeaning(
      activeLine,
      store.languageMode,
      store.playbackSpeed,
      {
        onComplete: () => {
          if (
            generation === this.loadGeneration &&
            useAppStore.getState().isPlaying
          ) {
            void this.handleMeaningFinished(generation);
          }
        },
      }
    );
  }

  public async togglePlayPause(): Promise<void> {
    setupPlayerSync();
    this.ensurePlayers();
    const store = useAppStore.getState();
    const {
      currentItem,
      isPlaying,
      activeLyricIndex,
      activeTeachingLineIndex,
      playbackPhase,
      narrationMode,
    } = store;

    if (!currentItem) {
      return;
    }

    if (isPlaying) {
      this.pausedFromPhase = playbackPhase;
      this.loadGeneration += 1;
      stopNarrationSync();
      store.setIsPlaying(false);
      store.setIsBuffering(false);
      store.setPlaybackPhase('idle');
      this.mainPlayer?.pause();
      this.dronePlayer?.pause();
      this.stopClock();
      return;
    }

    store.setIsPlaying(true);

    if (currentItem.lyrics.length > 0 && narrationMode === 'teacher') {
      const resumeLine = Math.max(0, activeTeachingLineIndex);
      if (this.pausedFromPhase === 'meaning') {
        const gen = ++this.loadGeneration;
        this.pausedFromPhase = null;
        const lyric = currentItem.lyrics[activeLyricIndex];
        if (lyric) {
          const lines = buildTeachingLines(lyric);
          const bgAsset =
            AMBIENT_ASSETS[currentItem.ambientPreset] ?? AMBIENT_ASSETS.tanpura;
          if (this.mainPlayer) {
            this.mainPlayer.replace(bgAsset);
            this.mainPlayer.loop = true;
            this.mainPlayer.volume =
              currentItem.kind === 'bhajan' || currentItem.kind === 'radio'
                ? 0.25
                : 0.14;
            this.mainPlayer.play();
          }
          await this.runTeacherExplainStep(
            currentItem,
            activeLyricIndex,
            lines,
            resumeLine,
            gen
          );
          return;
        }
      }
      this.pausedFromPhase = null;
      await this.loadAndPlayActiveLyric(
        currentItem,
        activeLyricIndex,
        true,
        undefined,
        resumeLine
      );
      return;
    }

    if (this.pausedFromPhase === 'meaning') {
      if (this.usingMeaningAudioFile && this.mainPlayer?.isLoaded) {
        this.pausedFromPhase = null;
        store.setPlaybackPhase('meaning');
        this.mainPlayer.play();
        this.dronePlayer?.pause();
        this.startClock();
        syncLockScreenMetadata(
          this.mainPlayer,
          currentItem,
          currentItem.lyrics[activeLyricIndex]?.label
        );
        return;
      }
      const gen = ++this.loadGeneration;
      this.recitationFinishedForGen = gen;
      this.pausedFromPhase = null;
      await this.startMeaningPhase(currentItem, activeLyricIndex, gen);
      this.startClock();
      return;
    }

    if (
      !this.hasLoadedOnce ||
      !this.mainPlayer ||
      (!this.mainPlayer.isLoaded && !this.usingAmbientFallback)
    ) {
      this.pausedFromPhase = null;
      await this.loadAndPlayActiveLyric(
        currentItem,
        activeLyricIndex,
        true,
        store.positionMs
      );
      return;
    }

    this.pausedFromPhase = null;
    store.setPlaybackPhase('reciting');
    this.mainPlayer.play();
    this.dronePlayer?.pause();
    this.startClock();
    syncLockScreenMetadata(
      this.mainPlayer,
      currentItem,
      currentItem.lyrics[activeLyricIndex]?.label
    );
  }

  public async seekToLyricIndex(
    lyricIndex: number,
    preservePositionMs?: number
  ): Promise<void> {
    const store = useAppStore.getState();
    const item = store.currentItem;
    if (!item || lyricIndex < 0 || lyricIndex >= item.lyrics.length) {
      return;
    }
    this.pausedFromPhase = null;
    this.usingMeaningAudioFile = false;
    stopNarrationSync();
    const line = item.lyrics[lyricIndex];
    const targetPos =
      preservePositionMs !== undefined && Number.isFinite(preservePositionMs)
        ? preservePositionMs
        : line.startTimeMs;

    store.setActiveLyricIndex(lyricIndex);
    store.setActiveTeachingLineIndex(0);
    store.setPositionMs(targetPos);

    if (
      (item.kind === 'bhajan' || item.kind === 'gita_hindi') &&
      item.audioUrl &&
      this.loadedSourceKey === item.audioUrl &&
      !this.usingAmbientFallback &&
      this.mainPlayer?.isLoaded &&
      store.narrationMode !== 'teacher'
    ) {
      const lyricSpanMs =
        item.lyrics[item.lyrics.length - 1]?.endTimeMs ?? item.durationMs;
      const realDurSec = this.mainPlayer.duration;
      const ratio = lyricSpanMs > 0 ? targetPos / lyricSpanMs : 0;
      const seekSec =
        Number.isFinite(realDurSec) && realDurSec > 0
          ? ratio * realDurSec
          : targetPos / 1000;
      this.safeSeek(seekSec);
      return;
    }

    await this.loadAndPlayActiveLyric(
      item,
      lyricIndex,
      store.isPlaying,
      targetPos,
      0
    );
  }

  public async seekToPositionMs(targetMs: number): Promise<void> {
    if (!Number.isFinite(targetMs)) return;
    const store = useAppStore.getState();
    const item = store.currentItem;
    if (!item) return;

    const isVerse = item.kind === 'chapter' || item.kind === 'shloka';
    const safeDur = Math.max(1, store.durationMs || item.durationMs);
    const clamped = Math.max(0, Math.min(safeDur, Math.round(targetMs)));
    store.setPositionMs(clamped);

    const lyrics = item.lyrics;
    if (lyrics.length > 0) {
      const lyricSpanMs =
        !isVerse && safeDur > 0
          ? lyrics[lyrics.length - 1]?.endTimeMs ?? safeDur
          : safeDur;
      const mappedForLyric =
        !isVerse && safeDur > 0 && lyricSpanMs > 0
          ? Math.round((clamped / safeDur) * lyricSpanMs)
          : clamped;

      let idx = lyrics.findIndex(
        (l) => mappedForLyric >= l.startTimeMs && mappedForLyric < l.endTimeMs
      );
      if (idx === -1) {
        idx =
          mappedForLyric >= lyrics[lyrics.length - 1].startTimeMs
            ? lyrics.length - 1
            : 0;
      }

      if (store.narrationMode === 'teacher') {
        const targetLyric = lyrics[idx];
        const lines = buildTeachingLines(targetLyric);
        const span = Math.max(1, targetLyric.endTimeMs - targetLyric.startTimeMs);
        const relRatio = Math.min(
          0.99,
          Math.max(0, (mappedForLyric - targetLyric.startTimeMs) / span)
        );
        const lineIdx = Math.min(
          Math.max(0, Math.floor(relRatio * lines.length)),
          Math.max(0, lines.length - 1)
        );
        await this.loadAndPlayActiveLyric(
          item,
          idx,
          store.isPlaying,
          clamped,
          lineIdx
        );
        return;
      }

      if (
        (isVerse && idx !== store.activeLyricIndex) ||
        store.playbackPhase === 'meaning'
      ) {
        await this.seekToLyricIndex(idx, clamped);
        return;
      }

      if (!isVerse && idx !== store.activeLyricIndex) {
        store.setActiveLyricIndex(idx);
      }
    }

    if (
      this.mainPlayer &&
      this.mainPlayer.isLoaded &&
      Number.isFinite(this.mainPlayer.duration) &&
      this.mainPlayer.duration > 0 &&
      !this.usingAmbientFallback
    ) {
      const line = lyrics[store.activeLyricIndex];
      if (line && isVerse) {
        const span = Math.max(1, line.endTimeMs - line.startTimeMs);
        const ratio = Math.min(
          0.98,
          Math.max(0, (clamped - line.startTimeMs) / span)
        );
        this.safeSeek(ratio * this.mainPlayer.duration);
      } else {
        this.safeSeek(clamped / 1000);
      }
    }
  }

  public async skipNext(): Promise<void> {
    const store = useAppStore.getState();
    const { currentItem, activeLyricIndex, queue, queueIndex } = store;
    if (!currentItem) return;

    this.pausedFromPhase = null;
    this.usingMeaningAudioFile = false;
    stopNarrationSync();

    if (
      (currentItem.kind === 'chapter' || currentItem.kind === 'shloka') &&
      activeLyricIndex + 1 < currentItem.lyrics.length
    ) {
      await this.seekToLyricIndex(activeLyricIndex + 1);
      return;
    }

    if (queue.length > 1) {
      const nextIdx = (queueIndex + 1) % queue.length;
      await this.playItem(queue[nextIdx], {
        queue,
        queueIndex: nextIdx,
        startLyricIndex: 0,
      });
    } else if (activeLyricIndex + 1 < currentItem.lyrics.length) {
      await this.seekToLyricIndex(activeLyricIndex + 1);
    }
  }

  public async skipPrevious(): Promise<void> {
    const store = useAppStore.getState();
    const { currentItem, activeLyricIndex, queue, queueIndex } = store;
    if (!currentItem) return;

    this.pausedFromPhase = null;
    this.usingMeaningAudioFile = false;
    stopNarrationSync();

    if (
      (currentItem.kind === 'chapter' || currentItem.kind === 'shloka') &&
      activeLyricIndex > 0
    ) {
      await this.seekToLyricIndex(activeLyricIndex - 1);
      return;
    }

    if (queue.length > 1) {
      const prevIdx = (queueIndex - 1 + queue.length) % queue.length;
      await this.playItem(queue[prevIdx], {
        queue,
        queueIndex: prevIdx,
        startLyricIndex: 0,
      });
    } else if (activeLyricIndex > 0) {
      await this.seekToLyricIndex(activeLyricIndex - 1);
    } else {
      await this.seekToPositionMs(0);
    }
  }

  public setPlaybackSpeed(speed: PlaybackSpeed): void {
    useAppStore.getState().setPlaybackSpeed(speed);
    try {
      this.mainPlayer?.setPlaybackRate(speed);
    } catch {
      // Ignore unsupported rate on specific platforms
    }
  }

  private async advanceAfterVerse(generation: number): Promise<void> {
    if (generation !== this.loadGeneration) return;
    const store = useAppStore.getState();
    const {
      currentItem,
      activeLyricIndex,
      repeatMode,
      queue,
      queueIndex,
      isShuffled,
    } = store;
    if (!currentItem) return;

    if (repeatMode === 'one') {
      if (
        (currentItem.kind === 'bhajan' || currentItem.kind === 'gita_hindi') &&
        currentItem.audioUrl &&
        store.narrationMode !== 'teacher'
      ) {
        await this.loadAndPlayActiveLyric(currentItem, 0, true, 0, 0);
      } else {
        await this.seekToLyricIndex(activeLyricIndex);
      }
      return;
    }

    const advancesPerLyric =
      currentItem.kind === 'chapter' ||
      currentItem.kind === 'shloka' ||
      (store.narrationMode === 'teacher' && currentItem.kind !== 'gita_hindi') ||
      (currentItem.kind === 'bhajan' && !currentItem.audioUrl);

    if (advancesPerLyric && activeLyricIndex + 1 < currentItem.lyrics.length) {
      await this.seekToLyricIndex(activeLyricIndex + 1);
      return;
    }

    if (currentItem.kind === 'radio') {
      await this.seekToLyricIndex(0);
      return;
    }

    if (queue.length > 1) {
      const nextIdx = isShuffled
        ? Math.floor(Math.random() * queue.length)
        : queueIndex + 1;
      if (nextIdx < queue.length) {
        await this.playItem(queue[nextIdx], {
          queue,
          queueIndex: nextIdx,
          startLyricIndex: 0,
        });
        return;
      }
      if (repeatMode === 'all') {
        await this.playItem(queue[0], {
          queue,
          queueIndex: 0,
          startLyricIndex: 0,
        });
        return;
      }
    }

    if (repeatMode === 'all') {
      if (
        (currentItem.kind === 'bhajan' || currentItem.kind === 'gita_hindi') &&
        currentItem.audioUrl &&
        store.narrationMode !== 'teacher'
      ) {
        await this.loadAndPlayActiveLyric(currentItem, 0, true, 0, 0);
      } else {
        await this.seekToLyricIndex(0);
      }
      return;
    }

    stopNarrationSync();
    this.usingMeaningAudioFile = false;
    store.setIsPlaying(false);
    store.setPlaybackPhase('idle');
    this.mainPlayer?.pause();
    this.dronePlayer?.pause();
    this.stopClock();
  }
}

export const audioEngine = new ShreeJiAudioEngine();
