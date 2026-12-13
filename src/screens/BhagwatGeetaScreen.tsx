import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  chapterToHindiNarrationPlayable,
  chapterToPlayable,
  getAllChapters,
  getChaptersByShatka,
  getShlokaById,
  shlokaToPlayable,
} from '../api/gitaRepository';
import { getHindiAudioForChapter } from '../data/gitaHindiAudio';
import {
  downloadChapterOffline,
  removeChapterOffline,
} from '../api/offlineManager';
import { audioEngine } from '../audio/audioEngine';
import { formatDurationMs } from '../audio/useSyncLyrics';
import { ChapterRow } from '../components/Cards/ChapterRow';
import { SectionHeader } from '../components/Cards/SectionHeader';
import { LargeTitleHeader } from '../components/Common/LargeTitleHeader';
import { LotusLogo } from '../components/Common/LotusLogo';
import {
  MiniEqualizerBars,
  SacredMandalaBackdrop,
} from '../components/Common/SacredAtmosphere';
import { GitaShloka, ShatkaType } from '../data/types';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

const ICONIC_SHLOKA_IDS = ['2.47', '4.7', '9.22', '11.32', '12.13', '15.7', '18.66'];

const SHATKA_OPTIONS: {
  key: 'all' | ShatkaType;
  label: string;
  range: string;
  subtitle: string;
  gradient: [string, string];
}[] = [
  {
    key: 'all',
    label: 'All 18',
    range: 'Adhyayas 1–18',
    subtitle: 'Complete Shrimad Bhagwad Gita across all 701 shlokas',
    gradient: ['#991B1B', '#FA243C'],
  },
  {
    key: 'karma',
    label: 'Karma Yoga',
    range: 'Adhyayas 1–6',
    subtitle: 'Selfless action, duty, and steadiness of mind',
    gradient: ['#9A3412', '#EA580C'],
  },
  {
    key: 'bhakti',
    label: 'Bhakti Yoga',
    range: 'Adhyayas 7–12',
    subtitle: 'Pure devotion, divine glory, and Vishwaroopa Darshana',
    gradient: ['#991B1B', '#E11D48'],
  },
  {
    key: 'jnana',
    label: 'Jnana Yoga',
    range: 'Adhyayas 13–18',
    subtitle: 'Transcendent wisdom, gunas, and final liberation',
    gradient: ['#3730A3', '#6366F1'],
  },
];

export function BhagwatGeetaScreen() {
  const theme = useTheme();
  const scrollY = useSharedValue(0);
  const [activeShatka, setActiveShatka] = useState<'all' | ShatkaType>('all');
  const [activeSection, setActiveSection] = useState<
    'chapters' | 'hindi_audio' | 'saved'
  >('chapters');

  const currentItem = useAppStore((s) => s.currentItem);
  const activeLyricIndex = useAppStore((s) => s.activeLyricIndex);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const languageMode = useAppStore((s) => s.languageMode);
  const bookmarkedShlokas = useAppStore((s) => s.bookmarkedShlokas);
  const offlineChapters = useAppStore((s) => s.offlineChapters);

  const toggleBookmarkShloka = useAppStore((s) => s.toggleBookmarkShloka);
  const setOfflineChapterRecord = useAppStore((s) => s.setOfflineChapterRecord);
  const clearOfflineChapter = useAppStore((s) => s.clearOfflineChapter);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const allChapters = useMemo(() => getAllChapters(), []);
  const displayedChapters = useMemo(() => {
    if (activeShatka === 'all') return allChapters;
    return getChaptersByShatka(activeShatka);
  }, [activeShatka, allChapters]);

  const iconicShlokas = useMemo(
    () =>
      ICONIC_SHLOKA_IDS.map((id) => getShlokaById(id)).filter(
        (s): s is GitaShloka => Boolean(s)
      ),
    []
  );

  const savedShlokas = useMemo(
    () =>
      bookmarkedShlokas
        .map((id) => getShlokaById(id))
        .filter((s): s is GitaShloka => Boolean(s)),
    [bookmarkedShlokas]
  );

  const totalDurationLabel = useMemo(() => {
    const totalMs = allChapters.reduce((sum, ch) => sum + ch.durationMs, 0);
    const totalMins = Math.round(totalMs / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }, [allChapters]);

  const downloadedCount = useMemo(
    () =>
      Object.values(offlineChapters).filter((r) => r.status === 'downloaded')
        .length,
    [offlineChapters]
  );

  const isGitaPlaying =
    isPlaying &&
    (currentItem?.kind === 'chapter' ||
      currentItem?.kind === 'shloka' ||
      currentItem?.kind === 'gita_hindi');
  const isHindiAudioPlaying =
    isPlaying && currentItem?.kind === 'gita_hindi';

  const activeVerseId = useMemo(() => {
    if (!currentItem) return null;
    const lyric = currentItem.lyrics[activeLyricIndex];
    if (lyric?.chapterNumber && lyric?.verseNumber) {
      return `${lyric.chapterNumber}.${lyric.verseNumber}`;
    }
    return currentItem.shlokaId ?? null;
  }, [activeLyricIndex, currentItem]);

  const activeShatkaMeta =
    SHATKA_OPTIONS.find((s) => s.key === activeShatka) ?? SHATKA_OPTIONS[0];

  const handlePlayChaptersQueue = (startIdx = 0) => {
    if (!displayedChapters.length) return;
    const chosen = displayedChapters[startIdx];
    if (chosen && currentItem?.chapterNumber === chosen.chapterNumber) {
      void audioEngine.togglePlayPause();
      return;
    }
    const queue = displayedChapters.map((c) => chapterToPlayable(c, 1));
    void audioEngine.playItem(queue[startIdx] ?? queue[0], {
      queue,
      queueIndex: startIdx,
      startLyricIndex: 0,
    });
  };

  const handlePlayAllGita = () => {
    if (isGitaPlaying) {
      void audioEngine.togglePlayPause();
      return;
    }
    const queue = allChapters.map((c) => chapterToPlayable(c, 1));
    if (queue.length > 0) {
      void audioEngine.playItem(queue[0], {
        queue,
        queueIndex: 0,
        startLyricIndex: 0,
      });
    }
  };

  const handlePlayAllHindiAudio = () => {
    if (isHindiAudioPlaying) {
      void audioEngine.togglePlayPause();
      return;
    }
    const queue = allChapters.map(chapterToHindiNarrationPlayable);
    if (queue.length > 0) {
      void audioEngine.playItem(queue[0], {
        queue,
        queueIndex: 0,
      });
    }
  };

  const handlePlayHindiChapter = (idx: number) => {
    const ch = allChapters[idx];
    if (!ch) return;
    if (currentItem?.id === `gita-hindi-${ch.chapterNumber}`) {
      void audioEngine.togglePlayPause();
      return;
    }
    const queue = allChapters.map(chapterToHindiNarrationPlayable);
    void audioEngine.playItem(queue[idx] ?? queue[0], {
      queue,
      queueIndex: idx,
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LargeTitleHeader
        title="Bhagwat Geeta"
        subtitle="18 Adhyayas • 701 Sanskrit Shlokas"
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Complete Gita Parayana Hero Banner */}
        <LinearGradient
          colors={['#7F1D1D', '#B91C1C', '#C2410C']}
          locations={[0, 0.58, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View pointerEvents="none" style={styles.mandalaBg}>
            <SacredMandalaBackdrop
              size={220}
              color="#FDE68A"
              opacity={0.18}
              rotate={isGitaPlaying}
            />
          </View>
          <View pointerEvents="none" style={styles.watermark}>
            <LotusLogo size={140} color="#FFFFFF" opacity={0.12} />
          </View>

          <View style={styles.heroEyebrowPill}>
            <Text style={styles.heroEyebrow}>
              SHRIMAD BHAGWAD GITA • ORIGINAL SANSKRIT
            </Text>
          </View>
          <Text style={styles.heroTitle}>Complete Gita Parayana</Text>
          <Text style={styles.heroSanskrit}>
            अथ श्रीमद्भगवद्गीता • 18 Adhyayas • {totalDurationLabel}
          </Text>

          <View style={styles.heroActions}>
            <Pressable
              onPress={handlePlayAllGita}
              style={({ pressed }) => [
                styles.heroPrimaryBtn,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons
                name={isGitaPlaying ? 'pause' : 'play'}
                size={15}
                color="#111111"
              />
              <Text style={styles.heroPrimaryText}>
                {isGitaPlaying ? 'Pause Gita' : 'Play Ch. 1 → 18'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handlePlayAllHindiAudio}
              style={({ pressed }) => [
                styles.heroSecondaryBtn,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name={isHindiAudioPlaying ? 'pause' : 'mic'}
                size={15}
                color="#FDE68A"
              />
              <Text style={styles.heroSecondaryText}>
                {isHindiAudioPlaying ? 'Pause Hindi' : 'Hindi Narration'}
              </Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Iconic Shlokas Horizontal Carousel */}
        <SectionHeader title="Iconic Shlokas" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {iconicShlokas.map((shloka) => {
            const isCurrent = activeVerseId === shloka.id;
            const isBookmarked = bookmarkedShlokas.includes(shloka.id);
            const meaning =
              languageMode === 'sa_hi' ? shloka.hindi : shloka.english;

            return (
              <Pressable
                key={shloka.id}
                onPress={() => {
                  if (isCurrent) {
                    void audioEngine.togglePlayPause();
                  } else {
                    void audioEngine.playItem(shlokaToPlayable(shloka), {
                      startLyricIndex: Math.max(0, shloka.verseNumber - 1),
                    });
                  }
                }}
                style={({ pressed }) => [
                  styles.iconicCard,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: isCurrent ? theme.accent : theme.border,
                  },
                  pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
                ]}
              >
                <View style={styles.iconicTopRow}>
                  <View
                    style={[
                      styles.verseBadge,
                      { backgroundColor: theme.goldSoft },
                    ]}
                  >
                    <Text
                      style={[styles.verseBadgeText, { color: theme.gold }]}
                    >
                      BG {shloka.id}
                    </Text>
                  </View>

                  <View style={styles.iconicIcons}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        void audioEngine.playShlokaMeaningOnly(
                          shlokaToPlayable(shloka),
                          Math.max(0, shloka.verseNumber - 1)
                        );
                      }}
                      hitSlop={6}
                      style={[
                        styles.miniHindiBtn,
                        { backgroundColor: theme.accentSoft },
                      ]}
                    >
                      <Ionicons name="volume-medium" size={11} color={theme.accent} />
                      <Text style={[styles.miniHindiText, { color: theme.accent }]}>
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
                        size={16}
                        color={isBookmarked ? theme.accent : theme.textTertiary}
                      />
                    </Pressable>
                    {isCurrent && isPlaying ? (
                      <MiniEqualizerBars active color={theme.accent} size="sm" />
                    ) : (
                      <Ionicons
                        name="play-circle"
                        size={22}
                        color={isCurrent ? theme.accent : theme.textSecondary}
                      />
                    )}
                  </View>
                </View>

                <Text
                  numberOfLines={2}
                  style={[styles.iconicSanskrit, { color: theme.textPrimary }]}
                >
                  {shloka.sanskrit}
                </Text>

                {languageMode !== 'sa_only' ? (
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.iconicMeaning,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {meaning}
                  </Text>
                ) : null}

                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    router.push(`/album/${shloka.chapterNumber}`);
                  }}
                  style={styles.iconicFooter}
                >
                  <Text
                    style={[styles.iconicChapterLink, { color: theme.accent }]}
                  >
                    Adhyaya {shloka.chapterNumber} • {shloka.speaker} →
                  </Text>
                </Pressable>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Adhyayas / Human Hindi Narration / Saved Shlokas Switcher */}
        <View
          style={[
            styles.subTabTrack,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => setActiveSection('chapters')}
            style={[
              styles.subTabPill,
              activeSection === 'chapters' && {
                backgroundColor: theme.accent,
                shadowColor: theme.accent,
                shadowOpacity: 0.25,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              },
            ]}
          >
            <Ionicons
              name="book"
              size={13}
              color={
                activeSection === 'chapters' ? '#FFFFFF' : theme.textSecondary
              }
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[
                styles.subTabText,
                {
                  color:
                    activeSection === 'chapters'
                      ? '#FFFFFF'
                      : theme.textPrimary,
                },
              ]}
            >
              Adhyayas (18)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveSection('hindi_audio')}
            style={[
              styles.subTabPill,
              activeSection === 'hindi_audio' && {
                backgroundColor: theme.accent,
                shadowColor: theme.accent,
                shadowOpacity: 0.25,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              },
            ]}
          >
            <Ionicons
              name="mic"
              size={13}
              color={
                activeSection === 'hindi_audio'
                  ? '#FFFFFF'
                  : theme.textSecondary
              }
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[
                styles.subTabText,
                {
                  color:
                    activeSection === 'hindi_audio'
                      ? '#FFFFFF'
                      : theme.textPrimary,
                },
              ]}
            >
              Hindi Audio (18)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveSection('saved')}
            style={[
              styles.subTabPill,
              activeSection === 'saved' && {
                backgroundColor: theme.accent,
                shadowColor: theme.accent,
                shadowOpacity: 0.25,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              },
            ]}
          >
            <Ionicons
              name="bookmark"
              size={13}
              color={
                activeSection === 'saved' ? '#FFFFFF' : theme.textSecondary
              }
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[
                styles.subTabText,
                {
                  color:
                    activeSection === 'saved' ? '#FFFFFF' : theme.textPrimary,
                },
              ]}
            >
              Saved ({savedShlokas.length})
            </Text>
          </Pressable>
        </View>

        {activeSection === 'chapters' ? (
          <>
            {/* Three Classical Shatkas Filter */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.shatkaChips}
            >
              {SHATKA_OPTIONS.map((opt) => {
                const selected = activeShatka === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setActiveShatka(opt.key)}
                    style={[
                      styles.shatkaChip,
                      {
                        backgroundColor: selected
                          ? theme.accent
                          : theme.surface,
                        borderColor: selected ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.shatkaChipLabel,
                        { color: selected ? '#FFFFFF' : theme.textPrimary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text
                      style={[
                        styles.shatkaChipRange,
                        {
                          color: selected
                            ? 'rgba(255,255,255,0.85)'
                            : theme.textTertiary,
                        },
                      ]}
                    >
                      {opt.range}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Active Shatka Banner + Offline Status */}
            <View
              style={[
                styles.shatkaBanner,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.shatkaBannerInfo}>
                <Text
                  style={[styles.shatkaBannerTitle, { color: theme.textPrimary }]}
                >
                  {activeShatkaMeta.label} • {activeShatkaMeta.range}
                </Text>
                <Text
                  style={[styles.shatkaBannerSub, { color: theme.textSecondary }]}
                >
                  {activeShatkaMeta.subtitle} • {downloadedCount}/18 offline
                </Text>
              </View>

              <Pressable
                onPress={() => handlePlayChaptersQueue(0)}
                style={[styles.playShatkaBtn, { backgroundColor: theme.accentSoft }]}
              >
                <Ionicons name="play" size={13} color={theme.accent} />
                <Text style={[styles.playShatkaText, { color: theme.accent }]}>
                  Play
                </Text>
              </Pressable>
            </View>

            {/* Quick 1–18 Adhyaya Jump Strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.jumpStrip}
            >
              {allChapters.map((ch) => {
                const isCur = currentItem?.chapterNumber === ch.chapterNumber;
                return (
                  <Pressable
                    key={ch.id}
                    onPress={() => router.push(`/album/${ch.chapterNumber}`)}
                    style={[
                      styles.jumpPill,
                      {
                        backgroundColor: isCur ? theme.accent : theme.surface,
                        borderColor: isCur ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.jumpNum,
                        { color: isCur ? '#FFFFFF' : theme.textPrimary },
                      ]}
                    >
                      {ch.chapterNumber}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Complete Adhyayas List */}
            <View
              style={[
                styles.chapterListWrap,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                },
              ]}
            >
              {displayedChapters.map((chapter, idx) => (
                <ChapterRow
                  key={chapter.id}
                  chapter={chapter}
                  isCurrent={
                    currentItem?.chapterNumber === chapter.chapterNumber &&
                    currentItem?.kind !== 'gita_hindi'
                  }
                  isPlaying={isPlaying}
                  offlineRecord={offlineChapters[chapter.chapterNumber]}
                  onPress={() => router.push(`/album/${chapter.chapterNumber}`)}
                  onPlayPress={() => handlePlayChaptersQueue(idx)}
                  onDownloadPress={() => {
                    const rec = offlineChapters[chapter.chapterNumber];
                    if (rec?.status === 'downloaded') {
                      void removeChapterOffline(chapter.chapterNumber).then(
                        () => clearOfflineChapter(chapter.chapterNumber)
                      );
                    } else {
                      void downloadChapterOffline(
                        chapter.chapterNumber,
                        setOfflineChapterRecord
                      );
                    }
                  }}
                />
              ))}
            </View>
          </>
        ) : activeSection === 'hindi_audio' ? (
          <View style={styles.hindiSectionWrap}>
            <View
              style={[
                styles.shatkaBanner,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.shatkaBannerInfo}>
                <Text
                  style={[styles.shatkaBannerTitle, { color: theme.textPrimary }]}
                >
                  Human Hindi Narration • Yatharth Geeta
                </Text>
                <Text
                  style={[styles.shatkaBannerSub, { color: theme.textSecondary }]}
                >
                  Swami Adgadanand • Complete 18 Chapters (Internet Archive)
                </Text>
              </View>
              <Pressable
                onPress={handlePlayAllHindiAudio}
                style={[styles.playShatkaBtn, { backgroundColor: theme.accentSoft }]}
              >
                <Ionicons
                  name={isHindiAudioPlaying ? 'pause' : 'play'}
                  size={13}
                  color={theme.accent}
                />
                <Text style={[styles.playShatkaText, { color: theme.accent }]}>
                  {isHindiAudioPlaying ? 'Pause' : 'Play All'}
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.chapterListWrap,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                  marginTop: 12,
                },
              ]}
            >
              {allChapters.map((chapter, idx) => {
                const hindiAudio = getHindiAudioForChapter(chapter.chapterNumber);
                const isCur = currentItem?.id === `gita-hindi-${chapter.chapterNumber}`;
                return (
                  <Pressable
                    key={`hindi-${chapter.id}`}
                    onPress={() => handlePlayHindiChapter(idx)}
                    style={({ pressed }) => [
                      styles.hindiRow,
                      {
                        borderBottomColor: theme.border,
                        backgroundColor: isCur ? theme.accentSoft : 'transparent',
                      },
                      pressed && { backgroundColor: theme.surface },
                    ]}
                  >
                    <LinearGradient
                      colors={chapter.gradientColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.hindiRowBadge}
                    >
                      {isCur && isPlaying ? (
                        <MiniEqualizerBars active color="#FDE68A" size="md" />
                      ) : (
                        <>
                          <Text style={styles.hindiRowNum}>{chapter.chapterNumber}</Text>
                          <Text style={styles.hindiRowSub}>हिन्दी</Text>
                        </>
                      )}
                    </LinearGradient>

                    <View style={styles.hindiRowMeta}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.hindiRowTitle,
                          { color: isCur ? theme.accent : theme.textPrimary },
                        ]}
                      >
                        {chapter.nameTranslation}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.hindiRowSubText, { color: theme.textSecondary }]}
                      >
                        {chapter.nameSanskrit} •{' '}
                        {hindiAudio
                          ? formatDurationMs(hindiAudio.durationMs)
                          : formatDurationMs(chapter.durationMs)}
                      </Text>
                    </View>

                    <Ionicons
                      name={isCur && isPlaying ? 'pause-circle' : 'play-circle'}
                      size={30}
                      color={isCur ? theme.accent : theme.textSecondary}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.savedWrap}>
            {savedShlokas.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="bookmark-outline"
                  size={34}
                  color={theme.textTertiary}
                />
                <Text
                  style={[styles.emptyText, { color: theme.textSecondary }]}
                >
                  Tap the bookmark icon on any shloka to save it here.
                </Text>
              </View>
            ) : (
              savedShlokas.map((shloka) => {
                const isCurrent = activeVerseId === shloka.id;
                const meaning =
                  languageMode === 'sa_hi' ? shloka.hindi : shloka.english;
                return (
                  <Pressable
                    key={shloka.id}
                    onPress={() =>
                      void audioEngine.playItem(shlokaToPlayable(shloka), {
                        startLyricIndex: Math.max(0, shloka.verseNumber - 1),
                      })
                    }
                    style={({ pressed }) => [
                      styles.savedCard,
                      {
                        backgroundColor: theme.surfaceElevated,
                        borderColor: isCurrent ? theme.accent : theme.border,
                      },
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <View style={styles.savedTopRow}>
                      <View
                        style={[
                          styles.verseBadge,
                          { backgroundColor: theme.accentSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.verseBadgeText,
                            { color: theme.accent },
                          ]}
                        >
                          BG {shloka.id}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.savedSpeaker,
                          { color: theme.textTertiary },
                        ]}
                      >
                        {shloka.speaker} • {formatDurationMs(shloka.durationMs)}
                      </Text>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleBookmarkShloka(shloka.id);
                        }}
                        hitSlop={8}
                      >
                        <Ionicons
                          name="bookmark"
                          size={18}
                          color={theme.accent}
                        />
                      </Pressable>
                    </View>

                    <Text
                      style={[
                        styles.savedSanskrit,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {shloka.sanskrit}
                    </Text>

                    {languageMode !== 'sa_only' ? (
                      <Text
                        style={[
                          styles.savedMeaning,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {meaning}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })
            )}
          </View>
        )}
      </Animated.ScrollView>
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
  heroCard: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 6,
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.28)',
    shadowColor: '#7F1D1D',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  mandalaBg: {
    position: 'absolute',
    right: -48,
    top: -36,
  },
  watermark: {
    position: 'absolute',
    right: -16,
    bottom: -22,
  },
  heroEyebrowPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 0, 0, 0.26)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  heroEyebrow: {
    color: '#FEF3C7',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.85,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 6,
  },
  heroSanskrit: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13.5,
    fontWeight: '600',
    marginTop: 4,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
  },
  heroPrimaryText: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '700',
  },
  heroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.28)',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
  },
  heroSecondaryText: {
    color: '#FDE68A',
    fontSize: 13,
    fontWeight: '700',
  },
  horizontalList: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    gap: 12,
  },
  iconicCard: {
    width: 254,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  iconicTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconicIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniHindiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  miniHindiText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  verseBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  verseBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  iconicSanskrit: {
    fontSize: 14.5,
    lineHeight: 21,
    fontWeight: '600',
  },
  iconicMeaning: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
  },
  iconicFooter: {
    marginTop: 10,
  },
  iconicChapterLink: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  subTabTrack: {
    flexDirection: 'row',
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 18,
    padding: 4,
    borderRadius: 15,
    borderWidth: 1,
    gap: 4,
  },
  subTabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 8.5,
    borderRadius: 11,
  },
  subTabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  shatkaChips: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    marginTop: 12,
    gap: 8,
  },
  shatkaChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shatkaChipLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  shatkaChipRange: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 1,
  },
  shatkaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  shatkaBannerInfo: {
    flex: 1,
  },
  shatkaBannerTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  shatkaBannerSub: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  playShatkaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  playShatkaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  jumpStrip: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    marginTop: 12,
    marginBottom: 10,
    gap: 6,
  },
  jumpPill: {
    width: 34,
    height: 30,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jumpNum: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  chapterListWrap: {
    marginHorizontal: LAYOUT.horizontalPadding,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  savedWrap: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    marginTop: 14,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  savedCard: {
    borderRadius: 16,
    padding: 15,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  savedTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  savedSpeaker: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  savedSanskrit: {
    fontSize: 16,
    lineHeight: 25,
    fontWeight: '600',
  },
  savedMeaning: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 8,
  },
  hindiSectionWrap: {
    marginTop: 0,
  },
  hindiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  hindiRowBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.28)',
  },
  hindiRowNum: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18,
  },
  hindiRowSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 1,
  },
  hindiRowMeta: {
    flex: 1,
  },
  hindiRowTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  hindiRowSubText: {
    fontSize: 12.5,
    marginTop: 2,
  },
});
