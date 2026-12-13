import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { LAYOUT } from '../../theme/tokens';
import { LotusLogo } from '../Common/LotusLogo';

interface EditorialHeroCardProps {
  eyebrow: string;
  title: string;
  sanskritQuote: string;
  translation: string;
  gradientColors: [string, string];
  isPlaying?: boolean;
  onPlayPress: () => void;
  onCardPress: () => void;
}

export function EditorialHeroCard({
  eyebrow,
  title,
  sanskritQuote,
  translation,
  gradientColors,
  isPlaying = false,
  onPlayPress,
  onCardPress,
}: EditorialHeroCardProps) {
  return (
    <Pressable
      onPress={onCardPress}
      style={({ pressed }) => [
        styles.wrapper,
        pressed && { transform: [{ scale: 0.985 }], opacity: 0.95 },
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {/* Subtle Decorative Watermark */}
        <View style={styles.watermark}>
          <LotusLogo size={136} color="#FFFFFF" opacity={0.14} />
        </View>

        <View style={styles.topRow}>
          <View style={styles.eyebrowBadge}>
            <Text style={styles.eyebrowText}>{eyebrow}</Text>
          </View>
          <Ionicons name="sparkles" size={16} color="rgba(255,255,255,0.85)" />
        </View>

        <Text style={styles.title}>{title}</Text>

        <Text numberOfLines={3} style={styles.sanskrit}>
          {sanskritQuote}
        </Text>

        <Text numberOfLines={2} style={styles.translation}>
          {translation}
        </Text>

        <View style={styles.footerRow}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onPlayPress();
            }}
            style={({ pressed }) => [
              styles.playPill,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={15}
              color="#111111"
            />
            <Text style={styles.playPillText}>
              {isPlaying ? 'Pause Shloka' : 'Listen Now'}
            </Text>
          </Pressable>

          <View style={styles.syncedPill}>
            <Ionicons name="volume-high" size={13} color="#FFFFFF" />
            <Text style={styles.syncedPillText}>Shloka + Meaning</Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: LAYOUT.horizontalPadding,
    marginTop: 6,
    borderRadius: LAYOUT.heroRadius,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  card: {
    borderRadius: LAYOUT.heroRadius,
    padding: 20,
    minHeight: 232,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    right: -18,
    top: -12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  eyebrowBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  eyebrowText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  sanskrit: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 27,
    fontWeight: '700',
    marginBottom: 8,
  },
  translation: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  syncedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.24)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  syncedPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
