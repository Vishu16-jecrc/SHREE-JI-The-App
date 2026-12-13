import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  bhajanToPlayable,
  getAllChapters,
  getBhajanById,
  getShlokaById,
  shlokaToPlayable,
} from '../api/gitaRepository';
import {
  downloadChapterOffline,
  removeChapterOffline,
} from '../api/offlineManager';
import { audioEngine } from '../audio/audioEngine';
import { ChapterRow } from '../components/Cards/ChapterRow';
import { SectionHeader } from '../components/Cards/SectionHeader';
import { LargeTitleHeader } from '../components/Common/LargeTitleHeader';
import { LotusLogo } from '../components/Common/LotusLogo';
import { ThemePreference } from '../data/types';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type LibraryTab = 'bookmarks' | 'bhajans' | 'downloads';

export function LibraryScreen() {
  const theme = useTheme();
  const scrollY = useSharedValue(0);
  const [activeTab, setActiveTab] = useState<LibraryTab>('bookmarks');

  const themePreference = useAppStore((s) => s.themePreference);
  const languageMode = useAppStore((s) => s.languageMode);
  const bookmarkedShlokas = useAppStore((s) => s.bookmarkedShlokas);
  const likedBhajans = useAppStore((s) => s.likedBhajans);
  const offlineChapters = useAppStore((s) => s.offlineChapters);
  const currentItem = useAppStore((s) => s.currentItem);
  const isPlaying = useAppStore((s) => s.isPlaying);

  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const toggleBookmarkShloka = useAppStore((s) => s.toggleBookmarkShloka);
  const toggleLikeBhajan = useAppStore((s) => s.toggleLikeBhajan);
  const setOfflineChapterRecord = useAppStore((s) => s.setOfflineChapterRecord);
  const clearOfflineChapter = useAppStore((s) => s.clearOfflineChapter);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const savedShlokas = useMemo(
    () =>
      bookmarkedShlokas
        .map((id) => getShlokaById(id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [bookmarkedShlokas]
  );

  const savedBhajans = useMemo(
    () =>
      likedBhajans
        .map((id) => getBhajanById(id))
        .filter((b): b is NonNullable<typeof b> => Boolean(b)),
    [likedBhajans]
  );

  const allChapters = useMemo(() => getAllChapters(), []);
  const downloadedCount = useMemo(
    () =>
      Object.values(offlineChapters).filter((r) => r.status === 'downloaded')
        .length,
    [offlineChapters]
  );

  const totalDownloadedMB = useMemo(() => {
    const bytes = Object.values(offlineChapters).reduce(
      (acc, item) => acc + (item.downloadedBytes || 0),
      0
    );
    return (bytes / (1024 * 1024)).toFixed(1);
  }, [offlineChapters]);

  const themeOptions: { key: ThemePreference; label: string }[] = [
    { key: 'light', label: 'Light' },
    { key: 'dark', label: 'OLED Dark' },
    { key: 'system', label: 'Auto' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LargeTitleHeader
        title="Library"
        subtitle="Bookmarks, Bhajans & Offline Cache"
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Appearance & Language Quick Controls */}
        <View
          style={[
            styles.prefsCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.prefRow}>
            <Text style={[styles.prefLabel, { color: theme.textPrimary }]}>
              Appearance
            </Text>
            <View
              style={[
                styles.segmentedWrap,
                { backgroundColor: theme.surfaceElevated },
              ]}
            >
              {themeOptions.map((opt) => {
                const active = themePreference === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setThemePreference(opt.key)}
                    style={[
                      styles.segPill,
                      active && { backgroundColor: theme.accent },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        { color: active ? '#FFFFFF' : theme.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Sub-tab Switcher */}
        <View style={styles.subTabs}>
          {[
            {
              key: 'bookmarks' as LibraryTab,
              label: `Shlokas (${savedShlokas.length})`,
              icon: 'bookmark' as const,
            },
            {
              key: 'bhajans' as LibraryTab,
              label: `Bhajans (${savedBhajans.length})`,
              icon: 'heart' as const,
            },
            {
              key: 'downloads' as LibraryTab,
              label: `Offline (${downloadedCount})`,
              icon: 'arrow-down-circle' as const,
            },
          ].map((item) => {
            const active = activeTab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setActiveTab(item.key)}
                style={[
                  styles.subTabPill,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={active ? '#FFFFFF' : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.subTabText,
                    { color: active ? '#FFFFFF' : theme.textPrimary },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'bookmarks' ? (
          <View style={styles.sectionBody}>
            <SectionHeader title="Bookmarked Shlokas" />
            {savedShlokas.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="bookmark-outline"
                  size={34}
                  color={theme.textTertiary}
                />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  Bookmark any shloka while listening or reading to save it here.
                </Text>
              </View>
            ) : (
              savedShlokas.map((shloka) => {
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
                      styles.shlokaCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <View style={styles.shlokaTop}>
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
                          styles.speakerText,
                          { color: theme.textTertiary },
                        ]}
                      >
                        {shloka.speaker}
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
                        styles.shlokaSanskrit,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {shloka.sanskrit}
                    </Text>

                    {languageMode !== 'sa_only' ? (
                      <Text
                        numberOfLines={3}
                        style={[
                          styles.shlokaMeaning,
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
        ) : null}

        {activeTab === 'bhajans' ? (
          <View style={styles.sectionBody}>
            <SectionHeader title="Liked Bhajans" />
            {savedBhajans.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="heart-outline"
                  size={34}
                  color={theme.textTertiary}
                />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  Tap the heart icon on any bhajan in New or Now Playing to add it here.
                </Text>
              </View>
            ) : (
              savedBhajans.map((bhajan) => {
                const isCurrent = currentItem?.id === bhajan.id;
                return (
                  <Pressable
                    key={bhajan.id}
                    onPress={() =>
                      void audioEngine.playItem(bhajanToPlayable(bhajan))
                    }
                    style={[
                      styles.bhajanRow,
                      { borderBottomColor: theme.border },
                    ]}
                  >
                    <LinearGradient
                      colors={bhajan.gradientColors}
                      style={styles.bhajanArt}
                    >
                      <LotusLogo size={22} color="#FFFFFF" opacity={0.94} />
                    </LinearGradient>
                    <View style={styles.bhajanInfo}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.bhajanTitle,
                          {
                            color: isCurrent
                              ? theme.accent
                              : theme.textPrimary,
                          },
                        ]}
                      >
                        {bhajan.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.bhajanSub,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {bhajan.artist} • {bhajan.prahar}
                      </Text>
                    </View>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        toggleLikeBhajan(bhajan.id);
                      }}
                      hitSlop={8}
                      style={{ marginRight: 10 }}
                    >
                      <Ionicons name="heart" size={19} color={theme.accent} />
                    </Pressable>
                    <Ionicons
                      name={isCurrent && isPlaying ? 'pause-circle' : 'play-circle'}
                      size={28}
                      color={isCurrent ? theme.accent : theme.textSecondary}
                    />
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}

        {activeTab === 'downloads' ? (
          <View style={styles.sectionBody}>
            <SectionHeader title="Offline Gita Chapters" />
            <View
              style={[
                styles.storageInfo,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Ionicons
                name="cloud-done-outline"
                size={18}
                color={theme.accent}
              />
              <Text
                style={[styles.storageText, { color: theme.textSecondary }]}
              >
                {downloadedCount} of 18 chapters cached offline •{' '}
                {totalDownloadedMB} MB used
              </Text>
            </View>

            {allChapters.map((chapter) => {
              const rec = offlineChapters[chapter.chapterNumber];
              const isDownloaded = rec?.status === 'downloaded';
              return (
                <ChapterRow
                  key={chapter.id}
                  chapter={chapter}
                  offlineRecord={rec}
                  isCurrent={
                    currentItem?.chapterNumber === chapter.chapterNumber
                  }
                  isPlaying={isPlaying}
                  onPress={() => router.push(`/album/${chapter.chapterNumber}`)}
                  onDownloadPress={() => {
                    if (isDownloaded) {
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
              );
            })}
          </View>
        ) : null}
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
  prefsCard: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 6,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  prefLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  segmentedWrap: {
    flexDirection: 'row',
    borderRadius: 9,
    padding: 2,
    gap: 2,
  },
  segPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  segText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  subTabs: {
    flexDirection: 'row',
    paddingHorizontal: LAYOUT.horizontalPadding,
    marginTop: 14,
    gap: 8,
  },
  subTabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionBody: {
    marginTop: 4,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  shlokaCard: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginBottom: 12,
    borderRadius: 16,
    padding: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shlokaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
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
  speakerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  shlokaSanskrit: {
    fontSize: 16,
    lineHeight: 25,
    fontWeight: '600',
  },
  shlokaMeaning: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 8,
  },
  bhajanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: LAYOUT.horizontalPadding,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bhajanArt: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bhajanInfo: {
    flex: 1,
    marginRight: 8,
  },
  bhajanTitle: {
    fontSize: 15.5,
    fontWeight: '600',
  },
  bhajanSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  storageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: LAYOUT.horizontalPadding,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  storageText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
