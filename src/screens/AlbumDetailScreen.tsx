import React, { useMemo } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  chapterToHindiNarrationPlayable,
  chapterToPlayable,
  getChapterByNumber,
  getShlokasForChapter,
  shlokaToPlayable,
} from '../api/gitaRepository';
import { getHindiAudioForChapter } from '../data/gitaHindiAudio';
import {
  downloadChapterOffline,
  removeChapterOffline,
} from '../api/offlineManager';
import { audioEngine } from '../audio/audioEngine';
import { formatDurationMs } from '../audio/useSyncLyrics';
import { LotusLogo } from '../components/Common/LotusLogo';
import {
  MiniEqualizerBars,
  SacredMandalaBackdrop,
} from '../components/Common/SacredAtmosphere';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

interface AlbumDetailScreenProps {
  chapterId: number;
}

export function AlbumDetailScreen({ chapterId }: AlbumDetailScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? 10 : Math.max(insets.top, 10);

  const chapter = useMemo(() => getChapterByNumber(chapterId), [chapterId]);
  const shlokas = useMemo(
    () => getShlokasForChapter(chapterId),
    [chapterId]
  );

  const currentItem = useAppStore((s) => s.currentItem);
  const activeLyricIndex = useAppStore((s) => s.activeLyricIndex);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const languageMode = useAppStore((s) => s.languageMode);
  const bookmarkedShlokas = useAppStore((s) => s.bookmarkedShlokas);
  const offlineChapters = useAppStore((s) => s.offlineChapters);

  const toggleBookmarkShloka = useAppStore((s) => s.toggleBookmarkShloka);
  const setOfflineChapterRecord = useAppStore((s) => s.setOfflineChapterRecord);
  const clearOfflineChapter = useAppStore((s) => s.clearOfflineChapter);
  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const isDark = theme.mode === 'dark';

  if (!chapter) {
    return (
      <View style={[styles.notFound, { backgroundColor: theme.background }]}>
        <Text style={[styles.notFoundText, { color: theme.textPrimary }]}>
          Adhyaya {chapterId} not found.
        </Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: theme.accent, fontWeight: '700' }}>
            Go Back
          </Text>
        </Pressable>
      </View>
    );
  }

  const offlineRecord = offlineChapters[chapter.chapterNumber];
  const isDownloaded = offlineRecord?.status === 'downloaded';
  const isDownloading = offlineRecord?.status === 'downloading';
  const isChapterPlaying =
    currentItem?.chapterNumber === chapter.chapterNumber &&
    currentItem?.kind !== 'gita_hindi' &&
    isPlaying;
  const hindiAudio = getHindiAudioForChapter(chapter.chapterNumber);
  const isHindiAudioCurrent = currentItem?.id === `gita-hindi-${chapter.chapterNumber}`;
  const isHindiAudioPlaying = isHindiAudioCurrent && isPlaying;

  const handlePlayAll = () => {
    if (isChapterPlaying) {
      void audioEngine.togglePlayPause();
      return;
    }
    void audioEngine.playItem(chapterToPlayable(chapter, 1), {
      startLyricIndex: 0,
    });
  };

  const handleShufflePlay = () => {
    if (!shlokas.length) return;
    const randIndex = Math.floor(Math.random() * shlokas.length);
    const chosen = shlokas[randIndex];
    void audioEngine.playItem(chapterToPlayable(chapter, chosen.verseNumber), {
      startLyricIndex: randIndex,
    });
  };

  const summaryText =
    languageMode === 'sa_hi' ? chapter.summaryHindi : chapter.summaryEnglish;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Gradient Artwork Header */}
        <LinearGradient
          colors={[
            chapter.gradientColors[0],
            chapter.gradientColors[1],
            theme.background,
          ]}
          locations={[0, 0.62, 1]}
          style={[styles.heroHeader, { paddingTop: topPad }]}
        >
          <View style={styles.navBar}>
            <Pressable
              onPress={() => router.back()}
              style={styles.navCircle}
              hitSlop={10}
            >
              <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
            </Pressable>

            <View style={styles.navRightGroup}>
              <Pressable
                onPress={() => setThemePreference(isDark ? 'light' : 'dark')}
                accessibilityLabel={
                  isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                }
                style={styles.navCircle}
                hitSlop={8}
              >
                <Ionicons
                  name={isDark ? 'sunny' : 'moon'}
                  size={17}
                  color={isDark ? '#FDE68A' : '#FFFFFF'}
                />
              </Pressable>

              <Pressable
                onPress={() => {
                  if (isDownloaded) {
                    void removeChapterOffline(chapter.chapterNumber).then(() =>
                      clearOfflineChapter(chapter.chapterNumber)
                    );
                  } else {
                    void downloadChapterOffline(
                      chapter.chapterNumber,
                      setOfflineChapterRecord
                    );
                  }
                }}
                style={styles.downloadChip}
              >
                <Ionicons
                  name={
                    isDownloaded
                      ? 'checkmark-circle'
                      : isDownloading
                      ? 'hourglass-outline'
                      : 'cloud-download-outline'
                  }
                  size={16}
                  color="#FFFFFF"
                />
                <Text style={styles.downloadChipText}>
                  {isDownloaded
                    ? 'Offline Ready'
                    : isDownloading
                    ? `${Math.round((offlineRecord?.progress ?? 0) * 100)}%`
                    : 'Download'}
                </Text>
              </Pressable>
            </View>
          </View>

          <LinearGradient
            colors={chapter.gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.albumSquare}
          >
            <View pointerEvents="none" style={styles.albumMandala}>
              <SacredMandalaBackdrop
                size={196}
                color="#FDE68A"
                opacity={0.18}
                rotate={isChapterPlaying}
              />
            </View>
            <View style={styles.albumLotusHalo}>
              <LotusLogo size={42} color="#FFFFFF" opacity={0.96} />
            </View>
            <Text style={styles.albumSqNum}>अध्याय {chapter.chapterNumber}</Text>
            <Text style={styles.albumSqSanskrit}>{chapter.nameSanskrit}</Text>
          </LinearGradient>

          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {chapter.nameTranslation}
          </Text>
          <Text style={[styles.meaning, { color: theme.accent }]}>
            {chapter.nameMeaning} • {chapter.shatka.toUpperCase()} YOGA
          </Text>
          <Text style={[styles.meta, { color: theme.textTertiary }]}>
            {chapter.versesCount} Shlokas • {formatDurationMs(chapter.durationMs)} •{' '}
            {chapter.reciter}
          </Text>

          {/* Apple Music Play & Shuffle Pills */}
          <View style={styles.actionRow}>
            <Pressable
              onPress={handlePlayAll}
              style={({ pressed }) => [
                styles.primaryPill,
                { backgroundColor: theme.accent },
                pressed && { opacity: 0.88 },
              ]}
            >
              <Ionicons
                name={isChapterPlaying ? 'pause' : 'play'}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.primaryPillText}>
                {isChapterPlaying ? 'Pause' : 'Play'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleShufflePlay}
              style={({ pressed }) => [
                styles.secondaryPill,
                { backgroundColor: theme.surface },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons name="shuffle" size={18} color={theme.accent} />
              <Text
                style={[styles.secondaryPillText, { color: theme.accent }]}
              >
                Shuffle
              </Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Chapter Summary + Human Hindi Audio Narration */}
        <View style={styles.infoBlock}>
          <Text
            numberOfLines={4}
            style={[styles.summary, { color: theme.textSecondary }]}
          >
            {summaryText}
          </Text>

          {hindiAudio ? (
            <Pressable
              onPress={() => {
                if (isHindiAudioCurrent) {
                  void audioEngine.togglePlayPause();
                } else {
                  void audioEngine.playItem(
                    chapterToHindiNarrationPlayable(chapter)
                  );
                }
              }}
              style={({ pressed }) => [
                styles.hindiAudioCard,
                {
                  backgroundColor: isHindiAudioCurrent
                    ? theme.accentSoft
                    : theme.surfaceElevated,
                  borderColor: isHindiAudioCurrent ? theme.accent : theme.border,
                },
                pressed && { opacity: 0.9 },
              ]}
            >
              <View
                style={[
                  styles.hindiAudioIcon,
                  { backgroundColor: theme.accentSoft },
                ]}
              >
                {isHindiAudioPlaying ? (
                  <MiniEqualizerBars active color={theme.accent} size="md" />
                ) : (
                  <Ionicons name="mic" size={18} color={theme.accent} />
                )}
              </View>
              <View style={styles.hindiAudioMeta}>
                <Text
                  numberOfLines={1}
                  style={[styles.hindiAudioTitle, { color: theme.textPrimary }]}
                >
                  Human Hindi Narration (Archive.org)
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.hindiAudioSub, { color: theme.textSecondary }]}
                >
                  {hindiAudio.narrator} • {formatDurationMs(hindiAudio.durationMs)}
                </Text>
              </View>
              <Ionicons
                name={isHindiAudioPlaying ? 'pause-circle' : 'play-circle'}
                size={30}
                color={theme.accent}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Shlokas List */}
        <View style={styles.shlokasList}>
          {shlokas.map((shloka, index) => {
            const isActiveShloka =
              currentItem?.chapterNumber === chapter.chapterNumber &&
              currentItem?.kind !== 'gita_hindi' &&
              activeLyricIndex === index;
            const isBookmarked = bookmarkedShlokas.includes(shloka.id);
            const meaning =
              languageMode === 'sa_hi' ? shloka.hindi : shloka.english;

            return (
              <Pressable
                key={shloka.id}
                onPress={() => {
                  if (
                    currentItem?.chapterNumber === chapter.chapterNumber &&
                    currentItem?.kind !== 'gita_hindi'
                  ) {
                    void audioEngine.seekToLyricIndex(index);
                  } else {
                    void audioEngine.playItem(shlokaToPlayable(shloka), {
                      startLyricIndex: index,
                    });
                  }
                }}
                style={({ pressed }) => [
                  styles.verseRow,
                  {
                    borderColor: isActiveShloka ? theme.accent : theme.border,
                    backgroundColor: isActiveShloka
                      ? theme.accentSoft
                      : theme.surfaceElevated,
                  },
                  pressed && { backgroundColor: theme.surface },
                ]}
              >
                <View style={styles.verseHeader}>
                  <View
                    style={[
                      styles.verseBadgePill,
                      {
                        backgroundColor: isActiveShloka
                          ? theme.accent
                          : theme.goldSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.verseNum,
                        {
                          color: isActiveShloka ? '#FFFFFF' : theme.gold,
                        },
                      ]}
                    >
                      {shloka.id} • {shloka.speaker}
                    </Text>
                  </View>

                  <View style={styles.verseActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        void audioEngine.playShlokaMeaningOnly(
                          shlokaToPlayable(shloka),
                          index
                        );
                      }}
                      hitSlop={6}
                      accessibilityLabel={`Listen Hindi meaning for Shloka ${shloka.id}`}
                      style={({ pressed }) => [
                        styles.hindiVerseBtn,
                        { backgroundColor: theme.accentSoft },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <Ionicons
                        name="volume-medium"
                        size={12}
                        color={theme.accent}
                      />
                      <Text
                        style={[
                          styles.hindiVerseBtnText,
                          { color: theme.accent },
                        ]}
                      >
                        हिन्दी
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        toggleBookmarkShloka(shloka.id);
                      }}
                      hitSlop={8}
                    >
                      <Ionicons
                        name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                        size={17}
                        color={isBookmarked ? theme.accent : theme.textTertiary}
                      />
                    </Pressable>
                    {isActiveShloka && isPlaying ? (
                      <MiniEqualizerBars active color={theme.accent} size="sm" />
                    ) : (
                      <Ionicons
                        name="play-circle-outline"
                        size={20}
                        color={isActiveShloka ? theme.accent : theme.textTertiary}
                      />
                    )}
                  </View>
                </View>

                <Text
                  style={[styles.verseSanskrit, { color: theme.textPrimary }]}
                >
                  {shloka.sanskrit}
                </Text>

                {languageMode !== 'sa_only' ? (
                  <Text
                    style={[
                      styles.verseMeaning,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {meaning}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 155,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  notFoundText: {
    fontSize: 16,
    fontWeight: '600',
  },
  heroHeader: {
    alignItems: 'center',
    paddingHorizontal: LAYOUT.horizontalPadding,
    paddingBottom: 18,
  },
  navBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  navRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.32)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  downloadChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  albumSquare: {
    width: 198,
    height: 198,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(253, 230, 138, 0.36)',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    elevation: 9,
  },
  albumMandala: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumLotusHalo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumSqNum: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 10,
  },
  albumSqSanskrit: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    marginTop: 16,
    textAlign: 'center',
  },
  meaning: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  meta: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginTop: 18,
  },
  primaryPill: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryPillText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryPill: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryPillText: {
    fontSize: 16,
    fontWeight: '700',
  },
  infoBlock: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    paddingBottom: 14,
  },
  summary: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  hindiAudioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  hindiAudioIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hindiAudioMeta: {
    flex: 1,
  },
  hindiAudioTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  hindiAudioSub: {
    fontSize: 12,
    marginTop: 2,
  },
  shlokasList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  verseRow: {
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  verseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  verseBadgePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  verseNum: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  verseActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hindiVerseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  hindiVerseBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  verseSanskrit: {
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '600',
  },
  verseMeaning: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 6,
  },
});
