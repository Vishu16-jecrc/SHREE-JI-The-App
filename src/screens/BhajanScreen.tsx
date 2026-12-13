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
import { formatDurationMs } from '../audio/useSyncLyrics';
import { SectionHeader } from '../components/Cards/SectionHeader';
import { LargeTitleHeader } from '../components/Common/LargeTitleHeader';
import { LotusLogo } from '../components/Common/LotusLogo';
import {
  MiniEqualizerBars,
  SacredMandalaBackdrop,
} from '../components/Common/SacredAtmosphere';
import { BhajanTrack, DeityType, PraharType } from '../data/types';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

interface DeityMeta {
  key: DeityType;
  title: string;
  sectionTitle: string;
  sanskrit: string;
  subtitle: string;
  gradient: [string, string];
}

const DEITY_SECTIONS: DeityMeta[] = [
  {
    key: 'Krishna',
    title: 'Shri Krishna',
    sectionTitle: 'Shri Krishna & Radha',
    sanskrit: 'श्री कृष्ण',
    subtitle: 'Vrindavan, Bansuri & Kirtan',
    gradient: ['#991B1B', '#FA243C'],
  },
  {
    key: 'Rama',
    title: 'Shri Rama',
    sectionTitle: 'Shri Rama Bhajans',
    sanskrit: 'श्री राम',
    subtitle: 'Tulsidas & Ram Dhun',
    gradient: ['#B45309', '#F59E0B'],
  },
  {
    key: 'Shiva',
    title: 'Mahadev Shiva',
    sectionTitle: 'Lord Shiva Stotrams',
    sanskrit: 'श्री शिव',
    subtitle: 'Tandava, Panchakshara & Rudra',
    gradient: ['#312E81', '#6366F1'],
  },
  {
    key: 'Ganesha',
    title: 'Shri Ganesha',
    sectionTitle: 'Lord Ganesha Aarti & Stotra',
    sanskrit: 'श्री गणेश',
    subtitle: 'Sukhakarta & Atharvashirsha',
    gradient: ['#B91C1C', '#EA580C'],
  },
  {
    key: 'Hanuman',
    title: 'Shri Hanuman',
    sectionTitle: 'Shri Hanuman Bhakti',
    sanskrit: 'श्री हनुमान',
    subtitle: 'Chalisa, Ashtak & Aarti',
    gradient: ['#9A3412', '#F97316'],
  },
  {
    key: 'Devi',
    title: 'Maa Devi',
    sectionTitle: 'Maa Devi (Durga • Lakshmi • Saraswati)',
    sanskrit: 'माँ भगवती',
    subtitle: 'Devi Stuti, Sri Suktam & Vidya',
    gradient: ['#86198F', '#EC4899'],
  },
  {
    key: 'Vishnu',
    title: 'Lord Vishnu',
    sectionTitle: 'Lord Vishnu & Narayana',
    sanskrit: 'श्री विष्णु',
    subtitle: 'Suprabhatam & Vishnu Suktam',
    gradient: ['#1E3A8A', '#2563EB'],
  },
  {
    key: 'Surya',
    title: 'Surya & Gayatri',
    sectionTitle: 'Surya Dev & Gayatri Mantra',
    sanskrit: 'श्री सूर्य देव',
    subtitle: 'Aditya Hrudayam & Savitr',
    gradient: ['#D97706', '#F59E0B'],
  },
  {
    key: 'Universal',
    title: 'Shanti & Nidra',
    sectionTitle: 'Universal Peace & Nidra',
    sanskrit: 'ॐ शान्ति',
    subtitle: 'Vedic Shanti Path & Rest',
    gradient: ['#0F172A', '#4338CA'],
  },
];

const PRAHAR_FILTERS: ('All' | PraharType)[] = [
  'All',
  'Morning Aarti',
  'Meditation Flutes',
  'Evening Kirtan',
  'Nidra',
];

export function BhajanScreen() {
  const theme = useTheme();
  const scrollY = useSharedValue(0);
  const [selectedDeity, setSelectedDeity] = useState<'All' | DeityType>('All');
  const [selectedPrahar, setSelectedPrahar] = useState<'All' | PraharType>('All');
  const [likedOnly, setLikedOnly] = useState(false);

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

  const countsByDeity = useMemo(() => {
    const map = new Map<DeityType, number>();
    for (const b of allBhajans) {
      map.set(b.deity, (map.get(b.deity) ?? 0) + 1);
    }
    return map;
  }, [allBhajans]);

  const filteredBhajans = useMemo(
    () =>
      allBhajans.filter((b) => {
        const matchDeity = selectedDeity === 'All' || b.deity === selectedDeity;
        const matchPrahar = selectedPrahar === 'All' || b.prahar === selectedPrahar;
        const matchLiked = !likedOnly || likedBhajans.includes(b.id);
        return matchDeity && matchPrahar && matchLiked;
      }),
    [allBhajans, likedBhajans, likedOnly, selectedDeity, selectedPrahar]
  );

  const groupedSections = useMemo(() => {
    return DEITY_SECTIONS.map((meta) => ({
      meta,
      tracks: filteredBhajans.filter((b) => b.deity === meta.key),
    })).filter((section) => section.tracks.length > 0);
  }, [filteredBhajans]);

  const isBhajanPlaying = isPlaying && currentItem?.kind === 'bhajan';

  const playQueue = (tracks: BhajanTrack[], startIndex = 0) => {
    const target = tracks[startIndex];
    if (!target) return;
    if (currentItem?.id === target.id) {
      void audioEngine.togglePlayPause();
      return;
    }
    const queue = tracks.map(bhajanToPlayable);
    void audioEngine.playItem(queue[startIndex], {
      queue,
      queueIndex: startIndex,
    });
  };

  const handlePlayAllFiltered = () => {
    const pool = filteredBhajans.length > 0 ? filteredBhajans : allBhajans;
    if (!pool.length) return;
    if (isBhajanPlaying) {
      void audioEngine.togglePlayPause();
      return;
    }
    playQueue(pool, 0);
  };

  const handleShuffleAll = () => {
    const pool = filteredBhajans.length > 0 ? filteredBhajans : allBhajans;
    if (!pool.length) return;
    const randIndex = Math.floor(Math.random() * pool.length);
    const queue = pool.map(bhajanToPlayable);
    void audioEngine.playItem(queue[randIndex], {
      queue,
      queueIndex: randIndex,
    });
  };

  const renderBhajanRow = (bhajan: BhajanTrack, queueSource: BhajanTrack[], idx: number) => {
    const isCurrent = currentItem?.id === bhajan.id;
    const liked = likedBhajans.includes(bhajan.id);

    return (
      <Pressable
        key={bhajan.id}
        onPress={() => playQueue(queueSource, idx)}
        style={({ pressed }) => [
          styles.bhajanRow,
          {
            borderBottomColor: theme.border,
            backgroundColor: isCurrent ? theme.accentSoft : 'transparent',
          },
          pressed && { backgroundColor: theme.surface },
        ]}
      >
        <LinearGradient
          colors={bhajan.gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.rowArtwork}
        >
          {isCurrent && isPlaying ? (
            <MiniEqualizerBars active color="#FDE68A" size="md" />
          ) : (
            <LotusLogo size={24} color="#FFFFFF" opacity={0.94} />
          )}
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
            {bhajan.artist} • {formatDurationMs(bhajan.durationMs)}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.rowMeta, { color: theme.textTertiary }]}
          >
            {bhajan.sanskritTitle} • {bhajan.prahar}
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
          size={30}
          color={isCurrent ? theme.accent : theme.textSecondary}
        />
      </Pressable>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LargeTitleHeader
        title="Bhajan"
        subtitle={`Every God • ${allBhajans.length} Original Bhajans & Aartis`}
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* All Deities Hero Banner */}
        <LinearGradient
          colors={['#881337', '#C81E3A', '#D97706']}
          locations={[0, 0.56, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View pointerEvents="none" style={styles.mandalaBg}>
            <SacredMandalaBackdrop
              size={220}
              color="#FDE68A"
              opacity={0.18}
              rotate={isBhajanPlaying}
            />
          </View>
          <View pointerEvents="none" style={styles.watermark}>
            <LotusLogo size={140} color="#FFFFFF" opacity={0.12} />
          </View>

          <View style={styles.heroEyebrowPill}>
            <Text style={styles.heroEyebrow}>
              SACRED DEVOTIONAL COLLECTION • ALL DEITIES
            </Text>
          </View>
          <Text style={styles.heroTitle}>Sarva Deva Bhajan Mala</Text>
          <Text style={styles.heroSub}>
            Krishna • Rama • Shiva • Ganesha • Hanuman • Devi • Vishnu • Surya
          </Text>

          <View style={styles.heroActions}>
            <Pressable
              onPress={handlePlayAllFiltered}
              style={({ pressed }) => [
                styles.heroPrimaryBtn,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons
                name={isBhajanPlaying ? 'pause' : 'play'}
                size={15}
                color="#111111"
              />
              <Text style={styles.heroPrimaryText}>
                {isBhajanPlaying
                  ? 'Pause Bhajan'
                  : `Play All (${filteredBhajans.length || allBhajans.length})`}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleShuffleAll}
              style={({ pressed }) => [
                styles.heroSecondaryBtn,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons name="shuffle" size={15} color="#FDE68A" />
              <Text style={styles.heroSecondaryText}>Shuffle</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Browse by God Horizontal Cards */}
        <SectionHeader
          title="Bhajans by God"
          actionLabel={selectedDeity !== 'All' ? 'Show All Gods' : undefined}
          onActionPress={
            selectedDeity !== 'All' ? () => setSelectedDeity('All') : undefined
          }
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.deityScroll}
        >
          <Pressable
            onPress={() => setSelectedDeity('All')}
            style={({ pressed }) => [
              styles.deityCardWrap,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
          >
            <LinearGradient
              colors={['#334155', '#0F172A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.deityCard,
                selectedDeity === 'All' && styles.deityCardSelected,
              ]}
            >
              <Text style={styles.deitySanskrit}>सर्व देवाः</Text>
              <Text style={styles.deityTitle}>All Gods</Text>
              <Text style={styles.deityCount}>{allBhajans.length} Bhajans</Text>
            </LinearGradient>
          </Pressable>

          {DEITY_SECTIONS.map((god) => {
            const selected = selectedDeity === god.key;
            const count = countsByDeity.get(god.key) ?? 0;
            return (
              <Pressable
                key={god.key}
                onPress={() => setSelectedDeity(selected ? 'All' : god.key)}
                style={({ pressed }) => [
                  styles.deityCardWrap,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                ]}
              >
                <LinearGradient
                  colors={god.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.deityCard, selected && styles.deityCardSelected]}
                >
                  <Text numberOfLines={1} style={styles.deitySanskrit}>
                    {god.sanskrit}
                  </Text>
                  <Text numberOfLines={1} style={styles.deityTitle}>
                    {god.title}
                  </Text>
                  <Text style={styles.deityCount}>
                    {count} {count === 1 ? 'Bhajan' : 'Bhajans'}
                  </Text>
                </LinearGradient>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Liked & Prahar Filter Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
        >
          <Pressable
            onPress={() => setLikedOnly((v) => !v)}
            style={[
              styles.filterChip,
              {
                backgroundColor: likedOnly ? theme.accent : theme.surface,
                borderColor: likedOnly ? theme.accent : theme.border,
              },
            ]}
          >
            <Ionicons
              name="heart"
              size={13}
              color={likedOnly ? '#FFFFFF' : theme.accent}
            />
            <Text
              style={[
                styles.filterText,
                { color: likedOnly ? '#FFFFFF' : theme.textPrimary },
              ]}
            >
              Liked ({likedBhajans.length})
            </Text>
          </Pressable>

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

        {/* Grouped Bhajan List by God */}
        {groupedSections.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="musical-notes-outline"
              size={34}
              color={theme.textTertiary}
            />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No bhajans match your current filter. Tap “All Gods” or clear the Prahar/Liked filter.
            </Text>
            <Pressable
              onPress={() => {
                setSelectedDeity('All');
                setSelectedPrahar('All');
                setLikedOnly(false);
              }}
              style={[styles.resetBtn, { backgroundColor: theme.accentSoft }]}
            >
              <Text style={[styles.resetText, { color: theme.accent }]}>
                Show All {allBhajans.length} Bhajans
              </Text>
            </Pressable>
          </View>
        ) : (
          groupedSections.map(({ meta, tracks }) => (
            <View key={meta.key} style={styles.deitySection}>
              <SectionHeader
                title={`${meta.sectionTitle} (${tracks.length})`}
                actionLabel="Play All"
                onActionPress={() => playQueue(tracks, 0)}
              />
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  },
                ]}
              >
                {tracks.map((bhajan, idx) => renderBhajanRow(bhajan, tracks, idx))}
              </View>
            </View>
          ))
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
    shadowColor: '#881337',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  mandalaBg: {
    position: 'absolute',
    right: -46,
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
  heroSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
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
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  heroSecondaryText: {
    color: '#FDE68A',
    fontSize: 13,
    fontWeight: '700',
  },
  deityScroll: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    gap: 10,
  },
  deityCardWrap: {
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  deityCard: {
    width: 136,
    height: 94,
    borderRadius: 16,
    padding: 12,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  deityCardSelected: {
    borderWidth: 2,
    borderColor: '#FDE68A',
  },
  deitySanskrit: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 11.5,
    fontWeight: '700',
  },
  deityTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  deityCount: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '600',
  },
  filterStrip: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    marginTop: 14,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  deitySection: {
    marginTop: 4,
  },
  sectionCard: {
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
  bhajanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowArtwork: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.25)',
  },
  rowInfo: {
    flex: 1,
    marginRight: 8,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  rowMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  heartBtn: {
    padding: 8,
    marginRight: 4,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 42,
    gap: 10,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  resetBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 4,
  },
  resetText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
