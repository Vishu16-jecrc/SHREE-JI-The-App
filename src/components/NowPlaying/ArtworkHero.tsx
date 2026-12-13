import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { LotusLogo } from '../Common/LotusLogo';
import {
  MiniEqualizerBars,
  SacredMandalaBackdrop,
} from '../Common/SacredAtmosphere';

interface ArtworkHeroProps {
  artworkTitle: string;
  artworkSubtitle: string;
  gradientColors: [string, string];
  isPlaying: boolean;
  compact?: boolean;
}

export function ArtworkHero({
  artworkTitle,
  artworkSubtitle,
  gradientColors,
  isPlaying,
  compact = false,
}: ArtworkHeroProps) {
  const scale = useSharedValue(isPlaying ? 1 : 0.9);

  useEffect(() => {
    scale.value = withSpring(isPlaying ? 1 : 0.9, {
      damping: 14,
      stiffness: 150,
    });
  }, [isPlaying, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (compact) {
    return (
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.compactSquare}
      >
        {isPlaying ? (
          <MiniEqualizerBars active color="#FDE68A" size="md" />
        ) : (
          <LotusLogo size={24} color="#FFFFFF" opacity={0.95} />
        )}
      </LinearGradient>
    );
  }

  return (
    <Animated.View style={[styles.heroWrap, animStyle]}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.mandalaBg} pointerEvents="none">
          <SacredMandalaBackdrop
            size={246}
            color="#FDE68A"
            opacity={0.18}
            rotate={isPlaying}
          />
        </View>
        <View style={styles.watermark} pointerEvents="none">
          <LotusLogo size={156} color="#FFFFFF" opacity={0.12} />
        </View>

        <View style={styles.centerBadge}>
          <View style={styles.lotusHalo}>
            <LotusLogo size={50} color="#FFFFFF" opacity={0.96} />
          </View>
          <Text numberOfLines={2} style={styles.artworkTitle}>
            {artworkTitle}
          </Text>
          <Text numberOfLines={2} style={styles.artworkSub}>
            {artworkSubtitle}
          </Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.42,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 18 },
    elevation: 14,
  },
  heroCard: {
    width: 248,
    height: 248,
    borderRadius: 26,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  mandalaBg: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermark: {
    position: 'absolute',
    right: -24,
    bottom: -24,
  },
  lotusHalo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  artworkTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 28,
  },
  artworkSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  compactSquare: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
});
