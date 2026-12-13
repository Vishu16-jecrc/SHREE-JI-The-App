import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { bhajanToPlayable, getAllBhajans } from '../api/gitaRepository';
import { audioEngine } from '../audio/audioEngine';
import { BhajanSquareCard } from '../components/Cards/BhajanSquareCard';
import { SectionHeader } from '../components/Cards/SectionHeader';
import { LargeTitleHeader } from '../components/Common/LargeTitleHeader';
import { LotusLogo } from '../components/Common/LotusLogo';
import { DeityType, PraharType } from '../data/types';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

const PRAHAR_FILTERS: ('All' | PraharType)[] = [
  'All',
  'Morning Aarti',
  'Meditation Flutes',
  'Evening Kirtan',
  'Nidra',
];

const DEITY_FILTERS: ('All' | DeityType)[] = [
  'All',
  'Krishna',
  'Rama',
  'Shiva',
  'Ganesha',
  'Hanuman',
  'Devi',
  'Vishnu',
  'Surya',
  'Universal',
];

export function NewScreen() {
  const theme = useTheme();
  const scrollY = useSharedValue(0);
  const [selectedPrahar, setSelectedPrahar] = useState<'All' | PraharType>('All');
  const [selectedDeity, setSelectedDeity] = useState<'All' | DeityType>('All');

  const currentItem = useAppStore((s) => s.currentItem);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const likedBhajans = useAppStore((s) => s.likedBhajans);
  const toggleLikeBhajan = useAppStore((s) => s.toggleLikeBhajan);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const allBhajans = useMemo(() => getAllBhajans(), []);
  const newReleases = useMemo(
    () => allBhajans.filter((b) => b.isNewRelease),
    [allBhajans]
  );

  const filteredBhajans = useMemo(
    () =>
      allBhajans.filter((b) => {
        const matchPrahar =
          selectedPrahar === 'All' || b.prahar === selectedPrahar;
        const matchDeity =
          selectedDeity === 'All' || b.deity === selectedDeity;
        return matchPrahar && matchDeity;
      }),
    [allBhajans, selectedPrahar, selectedDeity]
  );

  const featured = newReleases[0] ?? allBhajans[0];

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LargeTitleHeader
        title="New"
        subtitle="Releases & Prahar Collections"
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Featured Release Banner */}
        {featured ? (
          <Pressable
            onPress={() =>
              void audioEngine.playItem(bhajanToPlayable(featured), {
                queue: allBhajans.map(bhajanToPlayable),
                queueIndex: 0,
              })
            }
            style={({ pressed }) => [
              styles.featuredWrap,
              pressed && { transform: [{ scale: 0.985 }], opacity: 0.94 },
            ]}
          >
            <LinearGradient
              colors={featured.gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.featuredCard}
            >
              <View style={styles.watermark}>
                <LotusLogo size={140} color="#FFFFFF" opacity={0.16} />
              </View>
              <Text style={styles.featuredEyebrow}>
                NEW SACRED SINGLE • {featured.collectionTag}
              </Text>
              <Text style={styles.featuredTitle}>{featured.title}</Text>
              <Text style={styles.featuredSanskrit}>{featured.sanskritTitle}</Text>
              <Text style={styles.featuredArtist}>
                {featured.artist} • {featured.prahar}
              </Text>

              <View style={styles.featuredFooter}>
                <View style={styles.playPill}>
                  <Ionicons
                    name={
                      currentItem?.id === featured.id && isPlaying
                        ? 'pause'
                        : 'play'
                    }
                    size={14}
                    color="#111111"
                  />
                  <Text style={styles.playPillText}>
                    {currentItem?.id === featured.id && isPlaying
                      ? 'Playing Now'
                      : 'Play Release'}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </Pressable>
        ) : null}

        {/* New Releases Horizontal Carousel */}
        <SectionHeader title="Fresh Sacred Releases" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {newReleases.map((bhajan, idx) => (
            <BhajanSquareCard
              key={bhajan.id}
              title={bhajan.title}
              subtitle={bhajan.artist}
              badge={bhajan.collectionTag ?? bhajan.prahar}
              gradientColors={bhajan.gradientColors}
              isCurrent={currentItem?.id === bhajan.id}
              isPlaying={isPlaying}
              onPress={() =>
                void audioEngine.playItem(bhajanToPlayable(bhajan), {
                  queue: newReleases.map(bhajanToPlayable),
                  queueIndex: idx,
                })
              }
            />
          ))}
        </ScrollView>

        {/* Prahar Mood Chips */}
        <SectionHeader title="Browse by Prahar & Mood" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          {PRAHAR_FILTERS.map((prahar) => {
            const active = selectedPrahar === prahar;
            return (
              <Pressable
                key={prahar}
                onPress={() => setSelectedPrahar(prahar)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : theme.textPrimary },
                  ]}
                >
                  {prahar}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Deity Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.chipScroll, { marginTop: 8 }]}
        >
          {DEITY_FILTERS.map((deity) => {
            const active = selectedDeity === deity;
            return (
              <Pressable
                key={deity}
                onPress={() => setSelectedDeity(deity)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? theme.accentSoft
                      : theme.surfaceElevated,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? theme.accent : theme.textSecondary },
                  ]}
                >
                  {deity === 'All' ? 'All Deities' : deity}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Curated Track List */}
        <View style={styles.listWrap}>
          {filteredBhajans.map((bhajan, idx) => {
            const isCurrent = currentItem?.id === bhajan.id;
            const liked = likedBhajans.includes(bhajan.id);
            return (
              <Pressable
                key={bhajan.id}
                onPress={() =>
                  void audioEngine.playItem(bhajanToPlayable(bhajan), {
                    queue: filteredBhajans.map(bhajanToPlayable),
                    queueIndex: idx,
                  })
                }
                style={({ pressed }) => [
                  styles.bhajanRow,
                  { borderBottomColor: theme.border },
                  pressed && { backgroundColor: theme.surface },
                ]}
              >
                <LinearGradient
                  colors={bhajan.gradientColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.rowArtwork}
                >
                  <LotusLogo size={24} color="#FFFFFF" opacity={0.92} />
                </LinearGradient>

                <View style={styles.rowInfo}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.rowTitle,
                      { color: isCurrent ? theme.accent : theme.textPrimary },
                    ]}
                  >
                    {bhajan.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowSub, { color: theme.textSecondary }]}
                  >
                    {bhajan.artist} • {bhajan.deity} • {bhajan.prahar}
                  </Text>
                </View>

                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    toggleLikeBhajan(bhajan.id);
                  }}
                  hitSlop={8}
                  style={styles.heartBtn}
                >
                  <Ionicons
                    name={liked ? 'heart' : 'heart-outline'}
                    size={19}
                    color={liked ? theme.accent : theme.textTertiary}
                  />
                </Pressable>

                <Ionicons
                  name={isCurrent && isPlaying ? 'pause-circle' : 'play-circle'}
                  size={28}
                  color={isCurrent ? theme.accent : theme.textSecondary}
                />
              </Pressable>
            );
          })}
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
  featuredWrap: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 4,
    borderRadius: LAYOUT.heroRadius,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  featuredCard: {
    borderRadius: LAYOUT.heroRadius,
    padding: 20,
    minHeight: 196,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    right: -20,
    bottom: -18,
  },
  featuredEyebrow: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  featuredTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 6,
  },
  featuredSanskrit: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  featuredArtist: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    marginTop: 4,
  },
  featuredFooter: {
    marginTop: 14,
    flexDirection: 'row',
  },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  playPillText: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '700',
  },
  horizontalList: {
    paddingHorizontal: LAYOUT.horizontalPadding,
  },
  chipScroll: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listWrap: {
    marginTop: 14,
  },
  bhajanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: LAYOUT.horizontalPadding,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowArtwork: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowInfo: {
    flex: 1,
    marginRight: 8,
  },
  rowTitle: {
    fontSize: 15.5,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  heartBtn: {
    padding: 8,
    marginRight: 4,
  },
});
