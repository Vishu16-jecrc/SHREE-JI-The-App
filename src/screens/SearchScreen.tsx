import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
  searchLibraryLocal,
  shlokaToPlayable,
} from '../api/gitaRepository';
import { audioEngine } from '../audio/audioEngine';
import { ChapterRow } from '../components/Cards/ChapterRow';
import { SectionHeader } from '../components/Cards/SectionHeader';
import { LargeTitleHeader } from '../components/Common/LargeTitleHeader';
import { SacredMandalaBackdrop } from '../components/Common/SacredAtmosphere';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

const QUICK_QUERIES = ['2.47', '18.66', '11.32', 'Krishna', 'Yoga', 'धर्म'];

const BROWSE_CATEGORIES: {
  title: string;
  subtitle: string;
  query: string;
  gradient: [string, string];
}[] = [
  {
    title: 'Śrī Kṛṣṇa',
    subtitle: 'Bhajans & Gita',
    query: 'Krishna',
    gradient: ['#991B1B', '#FA243C'],
  },
  {
    title: 'Shri Rama',
    subtitle: 'Ram Dhun & Tulsidas',
    query: 'Rama',
    gradient: ['#B45309', '#F59E0B'],
  },
  {
    title: 'Mahadev Shiva',
    subtitle: 'Tandava & Rudrashtakam',
    query: 'Shiva',
    gradient: ['#312E81', '#6366F1'],
  },
  {
    title: 'Shri Ganesha',
    subtitle: 'Aarti & Atharvashirsha',
    query: 'Ganesha',
    gradient: ['#B91C1C', '#EA580C'],
  },
  {
    title: 'Shree Hanuman',
    subtitle: 'Chalisa, Ashtak & Aarti',
    query: 'Hanuman',
    gradient: ['#9A3412', '#EA580C'],
  },
  {
    title: 'Maa Devi',
    subtitle: 'Durga, Lakshmi, Saraswati',
    query: 'Devi',
    gradient: ['#86198F', '#EC4899'],
  },
  {
    title: 'Lord Vishnu',
    subtitle: 'Suprabhatam & Suktam',
    query: 'Vishnu',
    gradient: ['#1E3A8A', '#2563EB'],
  },
  {
    title: 'Surya & Gayatri',
    subtitle: 'Aditya Hrudayam',
    query: 'Surya',
    gradient: ['#D97706', '#F59E0B'],
  },
];

export function SearchScreen() {
  const theme = useTheme();
  const scrollY = useSharedValue(0);
  const [query, setQuery] = useState('');

  const languageMode = useAppStore((s) => s.languageMode);
  const currentItem = useAppStore((s) => s.currentItem);
  const isPlaying = useAppStore((s) => s.isPlaying);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const results = useMemo(() => searchLibraryLocal(query, 40), [query]);
  const hasQuery = query.trim().length > 0;
  const totalResults =
    results.shlokas.length + results.chapters.length + results.bhajans.length;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LargeTitleHeader
        title="Search"
        subtitle="Instant 701 Shlokas & Bhajans"
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* iOS Search Input Bar */}
        <View style={styles.searchBarWrap}>
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={theme.textTertiary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Verse (2.47), Sanskrit, Hindi, English, Deity..."
              placeholderTextColor={theme.textTertiary}
              style={[styles.input, { color: theme.textPrimary }]}
              autoCorrect={false}
              returnKeyType="search"
            />
            {hasQuery ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={theme.textTertiary}
                />
              </Pressable>
            ) : null}
          </View>

          {/* Quick Search Chips */}
          <View style={styles.quickRow}>
            {QUICK_QUERIES.map((tag) => (
              <Pressable
                key={tag}
                onPress={() => setQuery(tag)}
                style={[
                  styles.quickChip,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.quickChipText, { color: theme.textSecondary }]}
                >
                  {tag}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {!hasQuery ? (
          <>
            <SectionHeader title="Browse by Deity & Yoga" />
            <View style={styles.grid}>
              {BROWSE_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat.title}
                  onPress={() => setQuery(cat.query)}
                  style={({ pressed }) => [
                    styles.gridItem,
                    pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                  ]}
                >
                  <LinearGradient
                    colors={cat.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.categoryCard}
                  >
                    <View pointerEvents="none" style={styles.catMandala}>
                      <SacredMandalaBackdrop
                        size={112}
                        color="#FDE68A"
                        opacity={0.18}
                      />
                    </View>
                    <Text style={styles.catTitle}>{cat.title}</Text>
                    <Text style={styles.catSub}>{cat.subtitle}</Text>
                  </LinearGradient>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <View style={styles.resultsBody}>
            <View
              style={[
                styles.latencyBanner,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Ionicons name="flash" size={14} color={theme.accent} />
              <Text style={[styles.latencyText, { color: theme.textSecondary }]}>
                {totalResults} matches across 701 shlokas in {results.elapsedMs} ms
              </Text>
            </View>

            {results.chapters.length > 0 ? (
              <>
                <SectionHeader title="Adhyayas" />
                {results.chapters.map((chapter) => (
                  <ChapterRow
                    key={chapter.id}
                    chapter={chapter}
                    isCurrent={
                      currentItem?.chapterNumber === chapter.chapterNumber
                    }
                    isPlaying={isPlaying}
                    onPress={() => router.push(`/album/${chapter.chapterNumber}`)}
                    onPlayPress={() =>
                      void audioEngine.playItem(chapterToPlayable(chapter, 1))
                    }
                  />
                ))}
              </>
            ) : null}

            {results.bhajans.length > 0 ? (
              <>
                <SectionHeader title="Sacred Bhajans" />
                {results.bhajans.map((bhajan) => (
                  <Pressable
                    key={bhajan.id}
                    onPress={() =>
                      void audioEngine.playItem(bhajanToPlayable(bhajan))
                    }
                    style={[
                      styles.bhajanResult,
                      { borderBottomColor: theme.border },
                    ]}
                  >
                    <LinearGradient
                      colors={bhajan.gradientColors}
                      style={styles.bhajanBadge}
                    >
                      <Ionicons name="musical-note" size={18} color="#FFFFFF" />
                    </LinearGradient>
                    <View style={styles.bhajanMeta}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.bhajanTitle,
                          { color: theme.textPrimary },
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
                        {bhajan.artist} • {bhajan.deity}
                      </Text>
                    </View>
                    <Ionicons
                      name="play-circle"
                      size={26}
                      color={theme.accent}
                    />
                  </Pressable>
                ))}
              </>
            ) : null}

            {results.shlokas.length > 0 ? (
              <>
                <SectionHeader title="Shlokas" />
                {results.shlokas.map((shloka) => {
                  const translation =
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
                          backgroundColor: theme.surfaceElevated,
                          borderColor: theme.border,
                        },
                        pressed && { opacity: 0.88 },
                      ]}
                    >
                      <View style={styles.shlokaHeader}>
                        <View
                          style={[
                            styles.versePill,
                            { backgroundColor: theme.goldSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.versePillText,
                              { color: theme.gold },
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
                            void audioEngine.playShlokaMeaningOnly(
                              shlokaToPlayable(shloka),
                              Math.max(0, shloka.verseNumber - 1)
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
                        <Ionicons
                          name="play-circle"
                          size={22}
                          color={theme.accent}
                        />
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
                            styles.shlokaTranslation,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {translation}
                        </Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </>
            ) : null}

            {totalResults === 0 ? (
              <View style={styles.noMatch}>
                <Ionicons
                  name="search-outline"
                  size={32}
                  color={theme.textTertiary}
                />
                <Text
                  style={[styles.noMatchText, { color: theme.textSecondary }]}
                >
                  No shlokas or bhajans matched “{query}”. Try “2.47”, “dharma”, or “Krishna”.
                </Text>
              </View>
            ) : null}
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
  searchBarWrap: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    marginTop: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 15,
    paddingHorizontal: 14,
    gap: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 6,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 10,
  },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: LAYOUT.horizontalPadding,
    justifyContent: 'space-between',
    gap: 12,
  },
  gridItem: {
    width: '48%',
  },
  categoryCard: {
    height: 102,
    borderRadius: 16,
    padding: 14,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  catMandala: {
    position: 'absolute',
    right: -24,
    top: -22,
  },
  catTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  catSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  resultsBody: {
    marginTop: 12,
  },
  latencyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: LAYOUT.horizontalPadding,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  latencyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bhajanResult: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: LAYOUT.horizontalPadding,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bhajanBadge: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bhajanMeta: {
    flex: 1,
  },
  bhajanTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  bhajanSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  shlokaCard: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginBottom: 11,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  shlokaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  versePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  versePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  speakerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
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
  shlokaSanskrit: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  shlokaTranslation: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 6,
  },
  noMatch: {
    alignItems: 'center',
    padding: 36,
    gap: 10,
  },
  noMatchText: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
});
