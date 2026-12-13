import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getAllRadioStations, radioToPlayable } from '../api/gitaRepository';
import { audioEngine } from '../audio/audioEngine';
import { SectionHeader } from '../components/Cards/SectionHeader';
import { LargeTitleHeader } from '../components/Common/LargeTitleHeader';
import { LotusLogo } from '../components/Common/LotusLogo';
import {
  MiniEqualizerBars,
  PulsingLiveDot,
  SacredMandalaBackdrop,
} from '../components/Common/SacredAtmosphere';
import { useAppStore } from '../store/useAppStore';
import { LAYOUT } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export function RadioScreen() {
  const theme = useTheme();
  const scrollY = useSharedValue(0);
  const currentItem = useAppStore((s) => s.currentItem);
  const isPlaying = useAppStore((s) => s.isPlaying);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const stations = useMemo(() => getAllRadioStations(), []);
  const liveStation = stations[0];
  const otherStations = stations.slice(1);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <LargeTitleHeader
        title="Radio"
        subtitle="24/7 Devotional Broadcasts"
        scrollY={scrollY}
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Flagship 24/7 Live Kirtan Station */}
        {liveStation ? (
          <Pressable
            onPress={() =>
              void audioEngine.playItem(radioToPlayable(liveStation), {
                queue: stations.map(radioToPlayable),
                queueIndex: 0,
              })
            }
            style={({ pressed }) => [
              styles.heroWrap,
              pressed && { opacity: 0.94, transform: [{ scale: 0.985 }] },
            ]}
          >
            <LinearGradient
              colors={liveStation.gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View pointerEvents="none" style={styles.mandalaBg}>
                <SacredMandalaBackdrop
                  size={220}
                  color="#FDE68A"
                  opacity={0.18}
                  rotate={currentItem?.id === liveStation.id && isPlaying}
                />
              </View>
              <View style={styles.watermark}>
                <LotusLogo size={140} color="#FFFFFF" opacity={0.14} />
              </View>

              <View style={styles.liveBadgeRow}>
                <View style={styles.liveBadge}>
                  <PulsingLiveDot color="#4ADE80" size={7} />
                  <Text style={styles.liveBadgeText}>LIVE 24/7</Text>
                </View>
                <Text style={styles.listenersText}>
                  {liveStation.listenersCount}
                </Text>
              </View>

              <Text style={styles.heroTitle}>{liveStation.title}</Text>
              <Text style={styles.heroSub}>{liveStation.subtitle}</Text>
              <Text style={styles.heroProgram}>{liveStation.currentProgram}</Text>

              <View style={styles.tuneInRow}>
                <View style={styles.tuneInBtn}>
                  <Ionicons
                    name={
                      currentItem?.id === liveStation.id && isPlaying
                        ? 'pause'
                        : 'radio'
                    }
                    size={16}
                    color="#111111"
                  />
                  <Text style={styles.tuneInText}>
                    {currentItem?.id === liveStation.id && isPlaying
                      ? 'Listening Live'
                      : 'Tune In Live'}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </Pressable>
        ) : null}

        <SectionHeader title="Prahar & Meditation Stations" />

        <View style={styles.stationsList}>
          {otherStations.map((station, idx) => {
            const isCurrent = currentItem?.id === station.id;
            return (
              <Pressable
                key={station.id}
                onPress={() =>
                  void audioEngine.playItem(radioToPlayable(station), {
                    queue: stations.map(radioToPlayable),
                    queueIndex: idx + 1,
                  })
                }
                style={({ pressed }) => [
                  styles.stationCard,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: isCurrent ? theme.accent : theme.border,
                  },
                  pressed && { opacity: 0.88 },
                ]}
              >
                <LinearGradient
                  colors={station.gradientColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.stationArt}
                >
                  {isCurrent && isPlaying ? (
                    <MiniEqualizerBars active color="#FDE68A" size="md" />
                  ) : (
                    <LotusLogo size={32} color="#FFFFFF" opacity={0.94} />
                  )}
                </LinearGradient>

                <View style={styles.stationInfo}>
                  <View style={styles.stationTopRow}>
                    <Text
                      style={[
                        styles.stationCategory,
                        { color: theme.accent },
                      ]}
                    >
                      {station.category.toUpperCase()}
                    </Text>
                    <Text
                      style={[
                        styles.stationListeners,
                        { color: theme.textTertiary },
                      ]}
                    >
                      {station.listenersCount}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    style={[styles.stationTitle, { color: theme.textPrimary }]}
                  >
                    {station.title}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.stationSub, { color: theme.textSecondary }]}
                  >
                    {station.subtitle}
                  </Text>
                </View>

                <View
                  style={[
                    styles.stationPlayBtn,
                    {
                      backgroundColor: isCurrent
                        ? theme.accent
                        : theme.surfaceElevated,
                    },
                  ]}
                >
                  <Ionicons
                    name={isCurrent && isPlaying ? 'pause' : 'play'}
                    size={17}
                    color={isCurrent ? '#FFFFFF' : theme.accent}
                  />
                </View>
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
  heroWrap: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 6,
    borderRadius: 22,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  heroCard: {
    borderRadius: 22,
    padding: 20,
    minHeight: 212,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.28)',
  },
  mandalaBg: {
    position: 'absolute',
    right: -46,
    top: -36,
  },
  watermark: {
    position: 'absolute',
    right: -18,
    bottom: -18,
  },
  liveBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.34)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  listenersText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 10,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13.5,
    marginTop: 4,
  },
  heroProgram: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  tuneInRow: {
    marginTop: 14,
    flexDirection: 'row',
  },
  tuneInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
  },
  tuneInText: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '700',
  },
  stationsList: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    gap: 12,
  },
  stationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  stationArt: {
    width: 66,
    height: 66,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.25)',
  },
  stationInfo: {
    flex: 1,
    marginRight: 10,
  },
  stationTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  stationCategory: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  stationListeners: {
    fontSize: 11,
    fontWeight: '500',
  },
  stationTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  stationSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  stationPlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
