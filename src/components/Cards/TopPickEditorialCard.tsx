import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  MiniEqualizerBars,
  SacredMandalaBackdrop,
} from '../Common/SacredAtmosphere';

interface TopPickEditorialCardProps {
  eyebrow: string;
  sanskritTitle: string;
  sanskritMeta: string;
  title: string;
  subtitle: string;
  gradientColors: [string, string];
  isPlaying?: boolean;
  onCardPress: () => void;
  onPlayPress: () => void;
}

export function TopPickEditorialCard({
  eyebrow,
  sanskritTitle,
  sanskritMeta,
  title,
  subtitle,
  gradientColors,
  isPlaying = false,
  onCardPress,
  onPlayPress,
}: TopPickEditorialCardProps) {
  return (
    <Pressable
      onPress={onCardPress}
      style={({ pressed }) => [
        styles.wrapper,
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.94 },
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 1 }}
        style={styles.card}
      >
        <View pointerEvents="none" style={styles.watermark}>
          <SacredMandalaBackdrop
            size={182}
            color="#FDE68A"
            opacity={0.18}
            rotate={isPlaying}
          />
        </View>
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', 'rgba(10, 8, 18, 0.56)']}
          start={{ x: 0.5, y: 0.35 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.eyebrowPill}>
          <Text numberOfLines={1} style={styles.eyebrow}>
            {eyebrow}
          </Text>
        </View>

        <View style={styles.centerHero}>
          <Text numberOfLines={1} style={styles.sanskritTitle}>
            {sanskritTitle}
          </Text>
          <Text numberOfLines={1} style={styles.sanskritMeta}>
            {sanskritMeta}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.bottomText}>
            <Text numberOfLines={2} style={styles.title}>
              {title}
            </Text>
            <Text numberOfLines={2} style={styles.subtitle}>
              {subtitle}
            </Text>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onPlayPress();
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.playCircle,
              pressed && { transform: [{ scale: 0.92 }], opacity: 0.9 },
            ]}
          >
            {isPlaying ? (
              <MiniEqualizerBars active color="#D9381E" size="sm" />
            ) : (
              <Ionicons
                name="play"
                size={16}
                color="#D9381E"
                style={{ marginLeft: 2 }}
              />
            )}
          </Pressable>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 218,
    marginRight: 14,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  card: {
    height: 278,
    borderRadius: 20,
    padding: 16,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  watermark: {
    position: 'absolute',
    right: -36,
    top: -16,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  eyebrow: {
    color: '#FEF3C7',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.85,
    textTransform: 'uppercase',
  },
  centerHero: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  sanskritTitle: {
    color: '#FDE68A',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  sanskritMeta: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  bottomText: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '500',
    marginTop: 4,
  },
  playCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
