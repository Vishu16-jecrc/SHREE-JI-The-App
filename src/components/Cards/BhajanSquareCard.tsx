import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/useTheme';
import { LotusLogo } from '../Common/LotusLogo';
import {
  MiniEqualizerBars,
  SacredMandalaBackdrop,
} from '../Common/SacredAtmosphere';

interface BhajanSquareCardProps {
  title: string;
  subtitle: string;
  badge?: string;
  gradientColors: [string, string];
  isPlaying?: boolean;
  isCurrent?: boolean;
  size?: number;
  onPress: () => void;
}

export function BhajanSquareCard({
  title,
  subtitle,
  badge,
  gradientColors,
  isPlaying = false,
  isCurrent = false,
  size = 152,
  onPress,
}: BhajanSquareCardProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { width: size },
        pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.square,
          { width: size, height: size },
          isCurrent && { borderWidth: 2, borderColor: '#FDE68A' },
        ]}
      >
        <View style={styles.logoBg}>
          <SacredMandalaBackdrop
            size={size * 0.78}
            color="#FDE68A"
            opacity={0.2}
            rotate={isCurrent && isPlaying}
          />
        </View>
        <View style={styles.lotusCorner}>
          <LotusLogo size={size * 0.44} color="#FFFFFF" opacity={0.2} />
        </View>

        {badge ? (
          <View style={styles.badge}>
            <Text numberOfLines={1} style={styles.badgeText}>
              {badge}
            </Text>
          </View>
        ) : null}

        <View style={styles.bottomOverlay}>
          <View style={styles.playIndicator}>
            {isCurrent && isPlaying ? (
              <MiniEqualizerBars active color="#D9381E" size="sm" />
            ) : (
              <Ionicons
                name={isCurrent && isPlaying ? 'pause' : 'play'}
                size={14}
                color="#1B1410"
                style={{ marginLeft: 1.5 }}
              />
            )}
          </View>
        </View>
      </LinearGradient>

      <Text
        numberOfLines={1}
        style={[
          styles.title,
          { color: isCurrent ? theme.accent : theme.textPrimary },
        ]}
      >
        {title}
      </Text>
      <Text
        numberOfLines={1}
        style={[styles.subtitle, { color: theme.textTertiary }]}
      >
        {subtitle}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginRight: 14,
  },
  square: {
    borderRadius: 16,
    padding: 12,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  logoBg: {
    position: 'absolute',
    right: -22,
    bottom: -22,
  },
  lotusCorner: {
    position: 'absolute',
    left: 10,
    bottom: 10,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.32)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  bottomOverlay: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  playIndicator: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
});
