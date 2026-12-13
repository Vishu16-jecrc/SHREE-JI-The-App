import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../store/useAppStore';
import { useSyncLyrics } from '../../audio/useSyncLyrics';
import { audioEngine } from '../../audio/audioEngine';
import {
  buildTeachingLines,
  pickExplanationForMode,
} from '../../audio/teachingLesson';
import { ArtworkHero } from './ArtworkHero';
import { PlaybackScrubber } from './PlaybackScrubber';
import { AudioControls } from './AudioControls';
import { SyncedLyricsView } from './SyncedLyricsView';

export function NowPlayingSheet() {
  const isOpen = useAppStore((s) => s.isNowPlayingOpen);
  const setNowPlayingOpen = useAppStore((s) => s.setNowPlayingOpen);
  const currentItem = useAppStore((s) => s.currentItem);
  const isShuffled = useAppStore((s) => s.isShuffled);
  const repeatMode = useAppStore((s) => s.repeatMode);
  const playbackSpeed = useAppStore((s) => s.playbackSpeed);
  const bookmarkedShlokas = useAppStore((s) => s.bookmarkedShlokas);
  const likedBhajans = useAppStore((s) => s.likedBhajans);

  const toggleShuffle = useAppStore((s) => s.toggleShuffle);
  const cycleRepeatMode = useAppStore((s) => s.cycleRepeatMode);
  const toggleBookmarkShloka = useAppStore((s) => s.toggleBookmarkShloka);
  const toggleLikeBhajan = useAppStore((s) => s.toggleLikeBhajan);

  const {
    lyrics,
    activeLyricIndex,
    activeLine,
    positionMs,
    durationMs,
    languageMode,
    isPlaying,
    playbackPhase,
    narrationMode,
    activeTeachingLineIndex,
    seekToVerse,
  } = useSyncLyrics();

  const [tab, setTab] = useState<'player' | 'lyrics'>('player');
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetHeight = Math.max(620, height);
  const translateY = useSharedValue(sheetHeight);

  const closeSheet = useCallback(() => setNowPlayingOpen(false), [setNowPlayingOpen]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((e) => {
          if (e.translationY > 0) {
            translateY.set(e.translationY);
          }
        })
        .onEnd((e) => {
          if (e.translationY > 110 || e.velocityY > 680) {
            translateY.set(
              withTiming(sheetHeight, {
                duration: 200,
                easing: Easing.in(Easing.cubic),
              })
            );
            runOnJS(closeSheet)();
          } else {
            translateY.set(
              withTiming(0, {
                duration: 200,
                easing: Easing.out(Easing.cubic),
              })
            );
          }
        }),
    [closeSheet, sheetHeight, translateY]
  );

  useEffect(() => {
    if (isOpen) {
      translateY.set(
        withTiming(0, {
          duration: 240,
          easing: Easing.out(Easing.cubic),
        })
      );
    } else {
      translateY.set(
        withTiming(sheetHeight, {
          duration: 220,
          easing: Easing.in(Easing.cubic),
        })
      );
    }
  }, [isOpen, sheetHeight, translateY]);

  const animatedSheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!currentItem) {
    return null;
  }

  const activeVerseId =
    activeLine?.chapterNumber && activeLine?.verseNumber
      ? `${activeLine.chapterNumber}.${activeLine.verseNumber}`
      : currentItem.shlokaId;

  const isBookmarked =
    currentItem.kind === 'bhajan' && currentItem.bhajanId
      ? likedBhajans.includes(currentItem.bhajanId)
      : activeVerseId
      ? bookmarkedShlokas.includes(activeVerseId)
      : false;

  const handleToggleFavorite = () => {
    if (currentItem.kind === 'bhajan' && currentItem.bhajanId) {
      toggleLikeBhajan(currentItem.bhajanId);
    } else if (activeVerseId) {
      toggleBookmarkShloka(activeVerseId);
    }
  };

  return (
    <Animated.View
      pointerEvents={isOpen ? 'auto' : 'none'}
      style={[styles.overlay, animatedSheetStyle]}
    >
      {/* Dynamic Artwork Mesh Gradient Backdrop */}
      <LinearGradient
        colors={[
          currentItem.gradientColors[0],
          currentItem.gradientColors[1],
          '#150F24',
          '#0A0812',
        ]}
        locations={[0, 0.42, 0.76, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <BlurView
        intensity={52}
        tint="dark"
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: 'rgba(10, 8, 18, 0.34)' },
        ]}
      />

      {/* Top Drag Gesture Handle & Header */}
      <View
        style={[
          styles.innerContainer,
          {
            paddingTop: Platform.OS === 'web' ? 10 : Math.max(insets.top, 12),
            paddingBottom: Platform.OS === 'web' ? 22 : Math.max(insets.bottom, 16),
          },
        ]}
      >
        <GestureDetector gesture={panGesture}>
          <View style={styles.dragHeader}>
            <View style={styles.grabber} />
            <View style={styles.headerControls}>
              <Pressable onPress={closeSheet} hitSlop={10} style={styles.closeBtn}>
                <Ionicons name="chevron-down" size={24} color="#FFFFFF" />
              </Pressable>

              <View style={styles.modeSwitch}>
                <Pressable
                  onPress={() => setTab('player')}
                  style={[
                    styles.modePill,
                    tab === 'player' && styles.modePillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeText,
                      tab === 'player' && styles.modeTextActive,
                    ]}
                  >
                    Player
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setTab('lyrics')}
                  style={[
                    styles.modePill,
                    tab === 'lyrics' && styles.modePillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeText,
                      tab === 'lyrics' && styles.modeTextActive,
                    ]}
                  >
                    Synced Shlokas ({lyrics.length})
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={handleToggleFavorite}
                hitSlop={10}
                style={styles.closeBtn}
              >
                <Ionicons
                  name={isBookmarked ? 'heart' : 'heart-outline'}
                  size={22}
                  color={isBookmarked ? '#FF4D67' : '#FFFFFF'}
                />
              </Pressable>
            </View>
          </View>
        </GestureDetector>

        {tab === 'player' ? (
          <View style={styles.playerBody}>
            <ArtworkHero
              artworkTitle={activeLine?.label ?? currentItem.artworkTitle}
              artworkSubtitle={currentItem.artworkSubtitle}
              gradientColors={currentItem.gradientColors}
              isPlaying={isPlaying}
            />

            <View style={styles.titleBlock}>
              <Text numberOfLines={1} style={styles.trackTitle}>
                {currentItem.title}
              </Text>
              <Text numberOfLines={1} style={styles.trackSubtitle}>
                {currentItem.subtitle}
              </Text>
            </View>

            {/* Live Active Shloka / Bhajan Line-by-Line Teacher Preview Card */}
            {activeLine ? (
              (() => {
                const teachingLines =
                  narrationMode === 'teacher'
                    ? buildTeachingLines(activeLine)
                    : [];
                const activeTeacherLine =
                  teachingLines[
                    Math.min(
                      Math.max(0, activeTeachingLineIndex),
                      Math.max(0, teachingLines.length - 1)
                    )
                  ];

                const primarySanskrit = activeTeacherLine
                  ? activeTeacherLine.sanskritLine
                  : activeLine.sanskrit;
                const primaryMeaning = activeTeacherLine
                  ? pickExplanationForMode(activeTeacherLine, languageMode)
                  : languageMode === 'sa_hi'
                  ? activeLine.hindi
                  : activeLine.english;

                const hintText =
                  narrationMode === 'teacher' && activeTeacherLine
                    ? playbackPhase === 'meaning'
                      ? `🎓 Line ${activeTeacherLine.lineIndex + 1} of ${teachingLines.length} • Teacher Explaining`
                      : playbackPhase === 'reciting'
                      ? `🔊 Line ${activeTeacherLine.lineIndex + 1} of ${teachingLines.length} • Teacher Speaking Line`
                      : `Line ${activeTeacherLine.lineIndex + 1} of ${teachingLines.length} • Teacher Mode Ready`
                    : playbackPhase === 'meaning'
                    ? languageMode !== 'sa_en'
                      ? '✦ हिन्दी अर्थ • Playing shloka Hindi audio'
                      : '✦ Speaking meaning aloud • Tap for full view'
                    : playbackPhase === 'reciting'
                    ? currentItem.kind === 'gita_hindi'
                      ? 'ॐ Human Hindi Narration • Tap for synced shlokas'
                      : currentItem.kind === 'chapter' || currentItem.kind === 'shloka'
                      ? 'ॐ Reciting full shloka • Tap for synced shlokas'
                      : 'ॐ Playing original audio • Tap for synced lyrics'
                    : 'Tap for full synced lyrics';

                return (
                  <Pressable
                    onPress={() => setTab('lyrics')}
                    style={[
                      styles.miniShlokaCard,
                      playbackPhase === 'meaning' && styles.miniShlokaCardMeaning,
                    ]}
                  >
                    <Text numberOfLines={2} style={styles.miniShlokaSanskrit}>
                      {primarySanskrit}
                    </Text>
                    {languageMode !== 'sa_only' ? (
                      <Text
                        numberOfLines={2}
                        style={[
                          styles.miniShlokaMeaning,
                          playbackPhase === 'meaning' &&
                            styles.miniShlokaMeaningActive,
                        ]}
                      >
                        {primaryMeaning}
                      </Text>
                    ) : null}
                    <Text
                      style={[
                        styles.tapLyricsHint,
                        playbackPhase === 'meaning' && { color: '#FDE68A' },
                      ]}
                    >
                      {hintText}
                    </Text>
                  </Pressable>
                );
              })()
            ) : null}

            <View style={styles.bottomControls}>
              <PlaybackScrubber
                positionMs={positionMs}
                durationMs={durationMs}
                playbackSpeed={playbackSpeed}
                isLive={currentItem.isLive}
              />

              <AudioControls
                isPlaying={isPlaying}
                isShuffled={isShuffled}
                repeatMode={repeatMode}
                onPlayPause={() => void audioEngine.togglePlayPause()}
                onNext={() => void audioEngine.skipNext()}
                onPrev={() => void audioEngine.skipPrevious()}
                onToggleShuffle={toggleShuffle}
                onCycleRepeat={cycleRepeatMode}
              />
            </View>
          </View>
        ) : (
          <View style={styles.lyricsBody}>
            {/* Compact Header Bar inside Synced Lyrics */}
            <View style={styles.compactMetaRow}>
              <ArtworkHero
                artworkTitle={currentItem.artworkTitle}
                artworkSubtitle={currentItem.artworkSubtitle}
                gradientColors={currentItem.gradientColors}
                isPlaying={isPlaying}
                compact
              />
              <View style={styles.compactMetaText}>
                <Text numberOfLines={1} style={styles.compactTitle}>
                  {currentItem.title}
                </Text>
                <Text numberOfLines={1} style={styles.compactSub}>
                  Tap any shloka to seek & recite
                </Text>
              </View>
              <Pressable
                onPress={() => void audioEngine.togglePlayPause()}
                style={styles.compactPlayBtn}
              >
                <Ionicons
                  name={isPlaying ? 'pause' : 'play'}
                  size={20}
                  color="#111111"
                />
              </Pressable>
            </View>

            <View style={styles.lyricsScrollArea}>
              <SyncedLyricsView
                lyrics={lyrics}
                activeIndex={activeLyricIndex}
                languageMode={languageMode}
                playbackPhase={playbackPhase}
                narrationMode={narrationMode}
                activeTeachingLineIndex={activeTeachingLineIndex}
                onSelectVerse={seekToVerse}
                onSelectTeachingLine={(vIdx, lIdx) =>
                  void audioEngine.teachFromLine(vIdx, lIdx)
                }
              />
            </View>

            <AudioControls
              isPlaying={isPlaying}
              isShuffled={isShuffled}
              repeatMode={repeatMode}
              onPlayPause={() => void audioEngine.togglePlayPause()}
              onNext={() => void audioEngine.skipNext()}
              onPrev={() => void audioEngine.skipPrevious()}
              onToggleShuffle={toggleShuffle}
              onCycleRepeat={cycleRepeatMode}
            />
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 90,
    backgroundColor: '#111113',
  },
  innerContainer: {
    flex: 1,
    paddingHorizontal: 22,
  },
  dragHeader: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  grabber: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.38)',
    marginBottom: 10,
  },
  headerControls: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.34)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    padding: 3,
  },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  modePillActive: {
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  modeText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '600',
  },
  modeTextActive: {
    color: '#111111',
    fontWeight: '700',
  },
  playerBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  titleBlock: {
    marginTop: 4,
  },
  trackTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  trackSubtitle: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 14,
    marginTop: 2,
  },
  miniShlokaCard: {
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 16,
    padding: 13,
    marginTop: 8,
  },
  miniShlokaCardMeaning: {
    backgroundColor: 'rgba(245, 185, 66, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.52)',
  },
  miniShlokaSanskrit: {
    color: '#FFFFFF',
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: '600',
  },
  miniShlokaMeaning: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
  },
  miniShlokaMeaningActive: {
    color: '#FEF3C7',
    fontWeight: '600',
  },
  tapLyricsHint: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 5,
  },
  bottomControls: {
    marginTop: 4,
  },
  lyricsBody: {
    flex: 1,
  },
  compactMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  compactMetaText: {
    flex: 1,
  },
  compactTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  compactSub: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    marginTop: 2,
  },
  compactPlayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricsScrollArea: {
    flex: 1,
  },
});
