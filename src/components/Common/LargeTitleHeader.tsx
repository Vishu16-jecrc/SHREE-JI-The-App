import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/useTheme';
import { LAYOUT, TYPOGRAPHY } from '../../theme/tokens';
import { useAppStore } from '../../store/useAppStore';

interface LargeTitleHeaderProps {
  title: string;
  subtitle?: string;
  scrollY: SharedValue<number>;
  rightAction?: React.ReactNode;
}

export function LargeTitleHeader({
  title,
  subtitle,
  scrollY,
  rightAction,
}: LargeTitleHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === 'web' ? 4 : Math.max(insets.top, 8);
  const themePreference = useAppStore((s) => s.themePreference);
  const setThemePreference = useAppStore((s) => s.setThemePreference);

  const compactStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollY.value, [24, 52], [0, 1], Extrapolation.CLAMP);
    return { opacity };
  });

  const largeTitleStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollY.value, [0, 38], [1, 0], Extrapolation.CLAMP);
    const translateY = interpolate(
      scrollY.value,
      [0, 44],
      [0, -10],
      Extrapolation.CLAMP
    );
    return { opacity, transform: [{ translateY }] };
  });

  const isDark = themePreference === 'dark' || theme.mode === 'dark';

  return (
    <>
      {/* Compact Sticky Header when scrolled */}
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.stickyHeader,
          { paddingTop: topPadding, borderBottomColor: theme.border },
          compactStyle,
        ]}
      >
        <BlurView
          intensity={80}
          tint={theme.mode}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.surfaceGlass },
          ]}
        />
        <View style={styles.compactRow}>
          <Text
            numberOfLines={1}
            style={[TYPOGRAPHY.compactTitle, { color: theme.textPrimary }]}
          >
            {title}
          </Text>
        </View>
      </Animated.View>

      {/* Initial Large Title Block (34px) */}
      <Animated.View
        style={[
          styles.largeBlock,
          { paddingTop: topPadding + 10 },
          largeTitleStyle,
        ]}
      >
        <View style={styles.titleRow}>
          <View style={styles.titleLeft}>
            {subtitle ? (
              <Text style={[styles.subtitleLabel, { color: theme.accent }]}>
                {subtitle}
              </Text>
            ) : null}
            <Text style={[TYPOGRAPHY.largeTitle, { color: theme.textPrimary }]}>
              {title}
            </Text>
          </View>

          <View style={styles.actionsWrap}>
            {rightAction}
            <Pressable
              onPress={() => setThemePreference(isDark ? 'light' : 'dark')}
              accessibilityLabel={
                isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              style={({ pressed }) => [
                styles.themeButton,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: isDark ? theme.cardRim : theme.border,
                },
                pressed && { opacity: 0.84, transform: [{ scale: 0.96 }] },
              ]}
            >
              <Ionicons
                name={isDark ? 'sunny' : 'moon'}
                size={14}
                color={isDark ? theme.gold : theme.accent}
              />
              <Text style={[styles.themeBtnText, { color: theme.textPrimary }]}>
                {isDark ? 'Light' : 'Dark'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/library')}
              accessibilityLabel="Open Library and Shree Ji profile"
              style={styles.omAvatarWrap}
            >
              <LinearGradient
                colors={['#EA580C', '#B91C1C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.omAvatar}
              >
                <Text style={styles.omGlyph}>ॐ</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  compactRow: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: LAYOUT.horizontalPadding,
  },
  largeBlock: {
    paddingHorizontal: LAYOUT.horizontalPadding,
    paddingBottom: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleLeft: {
    flex: 1,
  },
  subtitleLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  actionsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  themeButton: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  themeBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  omAvatarWrap: {
    borderRadius: 17,
    shadowColor: '#D9381E',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  omAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(253, 230, 138, 0.72)',
  },
  omGlyph: {
    color: '#FFFBEB',
    fontSize: 15,
    fontWeight: '800',
  },
});
