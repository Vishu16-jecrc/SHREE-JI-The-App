import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/useTheme';
import { MiniEqualizerBars } from '../Common/SacredAtmosphere';

interface ContinueListeningCardProps {
  title: string;
  subtitle: string;
  progress: number; // 0..1
  gradientColors: [string, string];
  iconName?: keyof typeof Ionicons.glyphMap;
  isCurrent?: boolean;
  onPress: () => void;
}

export function ContinueListeningCard({
  title,
  subtitle,
  progress,
  gradientColors,
  iconName = 'book',
  isCurrent = false,
  onPress,
}: ContinueListeningCardProps) {
  const theme = useTheme();
  const clampedPct = Math.round(Math.min(100, Math.max(8, progress * 100)));

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surfaceElevated,
          borderColor: isCurrent ? theme.accent : theme.border,
        },
        pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.artwork}
      >
        {isCurrent ? (
          <MiniEqualizerBars active color="#FDE68A" size="sm" />
        ) : (
          <Ionicons name={iconName} size={20} color="#FDE68A" />
        )}
      </LinearGradient>

      <View style={styles.content}>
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
          style={[styles.subtitle, { color: theme.textSecondary }]}
        >
          {isCurrent ? `Now Playing • ${subtitle}` : subtitle}
        </Text>

        <View
          style={[styles.progressTrack, { backgroundColor: theme.surfaceSubtle }]}
        >
          <View
            style={[
              styles.progressFill,
              { width: `${clampedPct}%`, backgroundColor: theme.accent },
            ]}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 256,
    marginRight: 12,
    borderRadius: 16,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  artwork: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
    marginBottom: 6,
  },
  progressTrack: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
