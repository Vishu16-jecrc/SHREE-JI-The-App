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
  bhajanToPlayable,
  chapterToPlayable,
  getAllBhajans,
  getAllChapters,
  getBhajanById,
  getChapterByNumber,
  getChaptersByShatka,
  getDailyShloka,
  shlokaToPlayable,
} from '../api/gitaRepository';
import { downloadChapterOffline } from '../api/offlineManager';
import { audioEngine } from '../audio/audioEngine';
import { BhajanSquareCard } from '../components/Cards/BhajanSquareCard';
import { ChapterRow } from '../components/Cards/ChapterRow';
import { ContinueListeningCard } from '../components/Cards/ContinueListeningCard';
import { SectionHeader } from '../components/Cards/SectionHeader';
import { TopPickEditorialCard } from '../components/Cards/TopPickEditorialCard';
import { LargeTitleHeader } from '../components/Common/LargeTitleHeader';
import {
  MiniEqualizerBars,
  SacredMandalaBackdrop,
} from '../components/Common/SacredAtmosphere';
import { ShatkaType } from '../data/types';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

const SHATKAS: {
  key: ShatkaType;
  sanskritGlyph: string;
  title: string;
  subtitle: string;
  range: string;
  gradient: [string, string];
}[] = [
  {
    key: 'karma',
    sanskritGlyph: 'कर्म',
    title: 'Karma Yoga',
    subtitle: 'Selfless Action',
    range: 'Adhyayas 1–6',
    gradient: ['#9A3412', '#EA580C'],
  },
  {
    key: 'bhakti',
    sanskritGlyph: 'भक्ति',
    title: 'Bhakti Yoga',
    subtitle: 'Pure Devotion',
    range: 'Adhyayas 7–12',
    gradient: ['#991B1B', '#E11D48'],
  },
  {
    key: 'jnana',
    sanskritGlyph: 'ज्ञान',
    title: 'Jnana Yoga',
    subtitle: 'Transcendent Wisdom',
    range: 'Adhyayas 13–18',
    gradient: ['#3730A3', '#6366F1'],
  },
];

function getPraharGreeting(): string {
  const hr = new Date().getHours();
  if (hr >= 4 && hr < 11) return 'प्रभात वन्दन • MORNING SADHANA';
  if (hr >= 11 && hr < 16) return 'मध्याह्न चिन्तन • MIDDAY WISDOM';
  if (hr >= 16 && hr < 20) return 'सन्ध्या आरती • EVENING BHAKTI';
  return 'रात्रि ध्यान • QUIET REFLECTION';
}

export function HomeScreen() {
  const theme = useTheme();
  const scrollY = useSharedValue(0);
  const [activeShatka, setActiveShatka] = useState<'all' | ShatkaType>('all');

  const currentItem = useAppStore((s) => s.currentItem);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const positionMs = useAppStore((s) => s.positionMs);
  const durationMs = useAppStore((s) => s.durationMs);
  const recentItemIds = useAppStore((s) => s.recentItemIds);
  const offlineChapters = useAppStore((s) => s.offlineChapters);
  const setOfflineChapterRecord = useAppStore((s) => s.setOfflineChapterRecord);
  const setNowPlayingOpen = useAppStore((s) => s.setNowPlayingOpen);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const dailyShloka = useMemo(() => getDailyShloka(), []);
  const allChapters = useMemo(() => getAllChapters(), []);
  const allBhajans = useMemo(() => getAllBhajans(), []);
  const ch2 = useMemo(() => getChapterByNumber(2), []);
  const ch12 = useMemo(() => getChapterByNumber(12), []);
  const praharGreeting = useMemo(() => getPraharGreeting(), []);
  const isDailyPlaying =
    isPlaying &&
    currentItem?.chapterNumber === dailyShloka.chapterNumber &&
    currentItem?.kind !== 'gita_hindi';

  const displayedChapters = useMemo(() => {
    if (activeShatka === 'all') return allChapters;
    return getChaptersByShatka(activeShatka);
  }, [activeShatka, allChapters]);

  const topPicks = useMemo(() => {
    const achyutam = getBhajanById('bhajan-achyutam-keshavam');
    const shreeJi = getBhajanById('bhajan-shree-ji-kripa');
    const bansuri = getBhajanById('bhajan-vrindavan-bansuri');

    return [
      {
        id: 'pick-ch2',
        eyebrow: 'DAILY SHLOKA • CHAPTER 2',
        sanskritTitle: ch2?.nameSanskrit ?? 'साङ्ख्ययोग',
        sanskritMeta: '72 Shlokas • Sanskrit & Hindi',
        title: 'Yoga of Transcendental Wisdom',
        subtitle: 'BG 2.47 • Recitation & Meaning',
        gradientColors: ['#EA580C', '#431407'] as [string, string],
        isActivePlaying:
          isPlaying && currentItem?.chapterNumber === 2,
        onPlay: () => {
          if (currentItem?.chapterNumber === 2) {
            void audioEngine.togglePlayPause();
          } else {
            void audioEngine.playItem(shlokaToPlayable(dailyShloka), {
              startLyricIndex: Math.max(0, dailyShloka.verseNumber - 1),
            });
          }
        },
        onOpen: () => {
          router.push('/album/2');
        },
      },
      ...(achyutam
        ? [
            {
              id: achyutam.id,
              eyebrow: 'MORNING SANDHYA',
              sanskritTitle: 'अच्युतं केशवम्',
              sanskritMeta: 'Vrindavan Morning Aarti',
              title: 'Sacred Morning Krishna Kirtan',
              subtitle: achyutam.artist,
              gradientColors: ['#0E7490', '#0F172A'] as [string, string],
              isActivePlaying: isPlaying && currentItem?.id === achyutam.id,
              onPlay: () => {
                if (currentItem?.id === achyutam.id) {
                  void audioEngine.togglePlayPause();
                } else {
                  void audioEngine.playItem(bhajanToPlayable(achyutam));
                }
              },
              onOpen: () => {
                void audioEngine.playItem(bhajanToPlayable(achyutam));
                setNowPlayingOpen(true);
              },
            },
          ]
        : []),
      ...(shreeJi
        ? [
            {
              id: shreeJi.id,
              eyebrow: 'SHREE JI SIGNATURE',
              sanskritTitle: 'श्रीजी कृपा',
              sanskritMeta: 'Radhe Radhe • Barsana',
              title: shreeJi.title,
              subtitle: shreeJi.artist,
              gradientColors: ['#BE123C', '#500724'] as [string, string],
              isActivePlaying: isPlaying && currentItem?.id === shreeJi.id,
              onPlay: () => {
                if (currentItem?.id === shreeJi.id) {
                  void audioEngine.togglePlayPause();
                } else {
                  void audioEngine.playItem(bhajanToPlayable(shreeJi));
                }
              },
              onOpen: () => {
                void audioEngine.playItem(bhajanToPlayable(shreeJi));
                setNowPlayingOpen(true);
              },
            },
          ]
        : []),
      ...(ch12
        ? [
            {
              id: 'pick-ch12',
              eyebrow: 'BHAKTI YOGA • CHAPTER 12',
              sanskritTitle: ch12.nameSanskrit,
              sanskritMeta: '20 Shlokas • Path of Devotion',
              title: 'The Yoga of Loving Devotion',
              subtitle: 'Adhyaya 12 • Recitation & Meaning',
              gradientColors: ['#9A3412', '#7C2D12'] as [string, string],
              isActivePlaying: isPlaying && currentItem?.chapterNumber === 12,
              onPlay: () => {
                if (currentItem?.chapterNumber === 12) {
                  void audioEngine.togglePlayPause();
                } else {
                  void audioEngine.playItem(chapterToPlayable(ch12, 1));
                }
              },
              onOpen: () => {
                router.push('/album/12');
              },
            },
          ]
        : []),
      ...(bansuri
        ? [
            {
              id: bansuri.id,
              eyebrow: 'DHYANA INSTRUMENTAL',
              sanskritTitle: 'वृन्दावन बंसुरी',
              sanskritMeta: 'Raag Yaman • Meditation',
              title: bansuri.title,
              subtitle: bansuri.artist,
              gradientColors: ['#0F766E', '#134E4A'] as [string, string],
              isActivePlaying: isPlaying && currentItem?.id === bansuri.id,
              onPlay: () => {
                if (currentItem?.id === bansuri.id) {
                  void audioEngine.togglePlayPause();
                } else {
                  void audioEngine.playItem(bhajanToPlayable(bansuri));
                }
              },
              onOpen: () => {
                void audioEngine.playItem(bhajanToPlayable(bansuri));
                setNowPlayingOpen(true);
              },
            },
          ]
        : []),
    ];
  }, [ch12, ch2, currentItem, dailyShloka, isPlaying, setNowPlayingOpen]);

  const continueItems = useMemo(() => {
    const items: {
      id: string;
      title: string;
      subtitle: string;
      progress: number;
      gradient: [string, string];
      icon: 'book' | 'musical-notes';
      isCurrent: boolean;
      onPress: () => void;
    }[] = [];

    for (const id of recentItemIds) {
      if (id.startsWith('chapter-')) {
        const chNum = Number(id.replace('chapter-', ''));
        const ch = getChapterByNumber(chNum);
        if (ch) {
          const isCur = currentItem?.chapterNumber === ch.chapterNumber;
          const prog =
            isCur && durationMs > 0
              ? Math.min(1, Math.max(0.12, positionMs / durationMs))
              : chNum === 2
              ? 0.65
              : 0.38;
          const minsLeft = Math.max(
            1,
            Math.round(((1 - prog) * ch.durationMs) / 60000)
          );
          items.push({
            id,
            title: `Ch. ${ch.chapterNumber}: ${ch.nameTranslation}`,
            subtitle: `${minsLeft} min left`,
            progress: prog,
            gradient: ch.gradientColors,
            icon: 'book',
            isCurrent: isCur,
            onPress: () => router.push(`/album/${ch.chapterNumber}`),
          });
        }
      } else {
        const bhajan = getBhajanById(id);
        if (bhajan) {
          const isCur = currentItem?.id === bhajan.id;
          const prog =
            isCur && durationMs > 0
              ? Math.min(1, Math.max(0.12, positionMs / durationMs))
              : 0.48;
          const minsLeft = Math.max(
            1,
            Math.round(((1 - prog) * bhajan.durationMs) / 60000)
          );
          items.push({
            id,
            title: bhajan.title,
            subtitle: `${minsLeft} min left`,
            progress: prog,
            gradient: bhajan.gradientColors,
            icon: 'musical-notes',
            isCurrent: isCur,
            onPress: () => void audioEngine.playItem(bhajanToPlayable(bhajan)),
          });
        }
      }
    }
    return items;
  }, [currentItem, durationMs, positionMs, recentItemIds]);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LargeTitleHeader
        title="Home"
        subtitle="Shree Ji Sacred Audio"
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Daily Shloka Spotlight Hero Card */}
        <Pressable
          onPress={() => router.push(`/album/${dailyShloka.chapterNumber}`)}
          style={({ pressed }) => [
            styles.dailyHeroWrap,
            pressed && { opacity: 0.96, transform: [{ scale: 0.99 }] },
          ]}
        >
          <LinearGradient
            colors={['#881337', '#B91C1C', '#D97706']}
            locations={[0, 0.56, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.dailyHeroCard}
          >
            <View pointerEvents="none" style={styles.dailyMandalaBg}>
              <SacredMandalaBackdrop
                size={210}
                color="#FDE68A"
                opacity={0.18}
                rotate={isDailyPlaying}
              />
            </View>

            <View style={styles.dailyTopRow}>
              <View style={styles.dailyGreetingPill}>
                <Text style={styles.dailyGreetingText}>{praharGreeting}</Text>
              </View>
              <Text style={styles.dailyVerseBadge}>BG {dailyShloka.id}</Text>
            </View>

            <Text numberOfLines={2} style={styles.dailySanskrit}>
              {dailyShloka.sanskrit}
            </Text>
            <Text numberOfLines={2} style={styles.dailyMeaning}>
              {dailyShloka.hindi}
            </Text>

            <View style={styles.dailyActions}>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  void audioEngine.playItem(shlokaToPlayable(dailyShloka), {
                    startLyricIndex: Math.max(0, dailyShloka.verseNumber - 1),
                  });
                }}
                style={({ pressed }) => [
                  styles.dailyPrimaryBtn,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
                ]}
              >
                {isDailyPlaying ? (
                  <MiniEqualizerBars active color="#B91C1C" size="sm" />
                ) : (
                  <Ionicons name="play" size={14} color="#1B1410" />
                )}
                <Text style={styles.dailyPrimaryText}>
                  {isDailyPlaying ? 'Chanting 2.47' : 'Recite Shloka'}
                </Text>
              </Pressable>

              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  void audioEngine.playShlokaMeaningOnly(
                    shlokaToPlayable(dailyShloka),
                    Math.max(0, dailyShloka.verseNumber - 1)
                  );
                }}
                style={({ pressed }) => [
                  styles.dailySecondaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="volume-medium" size={14} color="#FEF3C7" />
                <Text style={styles.dailySecondaryText}>हिन्दी अर्थ</Text>
              </Pressable>
            </View>
          </LinearGradient>
        </Pressable>

        {/* Top Picks for You (Apple Music Portrait Editorial Cards) */}
        <SectionHeader title="Top Picks for You" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {topPicks.map((pick) => (
            <TopPickEditorialCard
              key={pick.id}
              eyebrow={pick.eyebrow}
              sanskritTitle={pick.sanskritTitle}
              sanskritMeta={pick.sanskritMeta}
              title={pick.title}
              subtitle={pick.subtitle}
              gradientColors={pick.gradientColors}
              isPlaying={pick.isActivePlaying}
              onCardPress={pick.onOpen}
              onPlayPress={pick.onPlay}
            />
          ))}
        </ScrollView>

        {/* Continue Listening (Compact Progress Cards) */}
        <SectionHeader title="Continue Listening" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {continueItems.map((item) => (
            <ContinueListeningCard
              key={item.id}
              title={item.title}
              subtitle={item.subtitle}
              progress={item.progress}
              gradientColors={item.gradient}
              iconName={item.icon}
              isCurrent={item.isCurrent}
              onPress={item.onPress}
            />
          ))}
        </ScrollView>

        {/* Three Classical Shatkas */}
        <SectionHeader title="Three Classical Shatkas" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {SHATKAS.map((shatka) => {
            const selected = activeShatka === shatka.key;
            return (
              <Pressable
                key={shatka.key}
                onPress={() =>
                  setActiveShatka(selected ? 'all' : shatka.key)
                }
                style={({ pressed }) => [
                  styles.shatkaCardWrap,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                ]}
              >
                <LinearGradient
                  colors={shatka.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.shatkaCard,
                    selected && { borderWidth: 2, borderColor: '#FDE68A' },
                  ]}
                >
                  <Text pointerEvents="none" style={styles.shatkaWatermark}>
                    {shatka.sanskritGlyph}
                  </Text>
                  <Text style={styles.shatkaRange}>{shatka.range}</Text>
                  <Text style={styles.shatkaTitle}>{shatka.title}</Text>
                  <Text style={styles.shatkaSub}>{shatka.subtitle}</Text>
                  <View style={styles.shatkaChip}>
                    <Text style={styles.shatkaChipText}>
                      {selected ? 'Filtered ✓' : 'Filter Chapters'}
                    </Text>
                  </View>
                </LinearGradient>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Sacred Bhajans */}
        <SectionHeader
          title="Sacred Bhajans"
          actionLabel="All Bhajans"
          onActionPress={() => router.push('/(tabs)/library')}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {allBhajans
            .filter((b) => b.isNewRelease)
            .map((bhajan, idx, featuredList) => (
              <BhajanSquareCard
                key={bhajan.id}
                title={bhajan.title}
                subtitle={bhajan.artist}
                badge={bhajan.deity}
                gradientColors={bhajan.gradientColors}
                isCurrent={currentItem?.id === bhajan.id}
                isPlaying={isPlaying}
                onPress={() =>
                  void audioEngine.playItem(bhajanToPlayable(bhajan), {
                    queue: featuredList.map(bhajanToPlayable),
                    queueIndex: idx,
                  })
                }
              />
            ))}
        </ScrollView>

        {/* Complete 18 Adhyayas */}
        <SectionHeader
          title={
            activeShatka === 'all'
              ? 'Complete Bhagavad Gita (18 Adhyayas)'
              : `${activeShatka.toUpperCase()} Yoga Adhyayas`
          }
          actionLabel={activeShatka !== 'all' ? 'Show All 18' : 'Open Gita Tab'}
          onActionPress={
            activeShatka !== 'all'
              ? () => setActiveShatka('all')
              : () => router.push('/(tabs)/new')
          }
        />

        <View
          style={[
            styles.chapterListContainer,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            },
          ]}
        >
          {displayedChapters.map((chapter) => (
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
              onPlayPress={() =>
                void audioEngine.playItem(chapterToPlayable(chapter, 1))
              }
              onDownloadPress={() =>
                void downloadChapterOffline(
                  chapter.chapterNumber,
                  setOfflineChapterRecord
                )
              }
            />
          ))}
        </View>

        <View
          style={[
            styles.statsBanner,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Ionicons name="musical-notes" size={18} color={theme.accent} />
          <Text style={[styles.statsText, { color: theme.textSecondary }]}>
            SHREE JI • 18 Adhyayas • 701 Shlokas • Original Recitation & Bhajans
          </Text>
        </View>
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
  horizontalList: {
    paddingHorizontal: LAYOUT.horizontalPadding,
  },
  dailyHeroWrap: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 6,
    borderRadius: 22,
    shadowColor: '#991B1B',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  dailyHeroCard: {
    borderRadius: 22,
    padding: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.3)',
  },
  dailyMandalaBg: {
    position: 'absolute',
    right: -46,
    top: -36,
  },
  dailyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dailyGreetingPill: {
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  dailyGreetingText: {
    color: '#FEF3C7',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.75,
  },
  dailyVerseBadge: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dailySanskrit: {
    color: '#FFFFFF',
    fontSize: 16.5,
    lineHeight: 24,
    fontWeight: '700',
  },
  dailyMeaning: {
    color: 'rgba(255, 250, 240, 0.86)',
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 6,
  },
  dailyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  dailyPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFDF9',
    paddingHorizontal: 14,
    paddingVertical: 8.5,
    borderRadius: 999,
  },
  dailyPrimaryText: {
    color: '#1B1410',
    fontSize: 12.5,
    fontWeight: '800',
  },
  dailySecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.34)',
    paddingHorizontal: 13,
    paddingVertical: 8.5,
    borderRadius: 999,
  },
  dailySecondaryText: {
    color: '#FEF3C7',
    fontSize: 12.5,
    fontWeight: '700',
  },
  shatkaCardWrap: {
    marginRight: 12,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  shatkaCard: {
    width: 176,
    height: 128,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  shatkaWatermark: {
    position: 'absolute',
    right: 10,
    top: 4,
    fontSize: 54,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.14)',
  },
  shatkaRange: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  shatkaTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  shatkaSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '500',
  },
  shatkaChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.26)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  shatkaChipText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '600',
  },
  chapterListContainer: {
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
  statsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 22,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statsText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
