import React, { useMemo } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { audioEngine } from '../../audio/audioEngine';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';

interface DevicePreviewFrameProps {
  children: React.ReactNode;
}

/**
 * On Android/iOS and small screens, renders edge-to-edge full screen.
 * On Desktop Web preview, wraps the mobile viewport inside an iOS 18 device frame
 * with live Audio On/Off and Light/Dark toggles matching the Apple Music preview layout.
 */
export function DevicePreviewFrame({ children }: DevicePreviewFrameProps) {
  const { width, height } = useWindowDimensions();
  const theme = useTheme();
  const isPlaying = useAppStore((s) => s.isPlaying);
  const currentItem = useAppStore((s) => s.currentItem);
  const setThemePreference = useAppStore((s) => s.setThemePreference);

  const isDesktopPreview = Platform.OS === 'web' && width > 560;

  const frameDimensions = useMemo(() => {
    const maxFrameHeight = Math.max(660, Math.min(860, height - 74));
    const frameWidth = Math.min(402, Math.round(maxFrameHeight * 0.465));
    return { width: frameWidth, height: maxFrameHeight };
  }, [height]);

  if (!isDesktopPreview) {
    return (
      <View style={[styles.fullScreen, { backgroundColor: theme.background }]}>
        {children}
      </View>
    );
  }

  const isDark = theme.mode === 'dark';

  return (
    <View
      style={[
        styles.desktopBackdrop,
        { backgroundColor: isDark ? '#07050E' : '#EFE7DA' },
      ]}
    >
      {/* Top Preview Header matching iOS 18 Preview Chrome */}
      <View style={styles.toolbar}>
        <View style={styles.toolbarLeft}>
          <View style={[styles.appIconBadge, { backgroundColor: theme.accent }]}>
            <Ionicons name="musical-notes" size={12} color="#FFFFFF" />
          </View>
          <Text style={[styles.toolbarBrand, { color: theme.textPrimary }]}>
            SHREE JI • iOS 18
          </Text>
        </View>

        <View style={styles.toolbarActions}>
          <Pressable
            onPress={() => void audioEngine.togglePlayPause()}
            style={[
              styles.toolbarPill,
              {
                backgroundColor: isDark ? '#151122' : '#FFFDF9',
                borderColor: isPlaying ? theme.accent : theme.border,
              },
            ]}
          >
            <Ionicons
              name={isPlaying ? 'volume-high' : 'volume-mute'}
              size={13}
              color={isPlaying ? theme.accent : theme.textTertiary}
            />
            <Text style={[styles.toolbarPillText, { color: theme.textPrimary }]}>
              {isPlaying ? 'Audio On' : 'Audio Off'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setThemePreference(isDark ? 'light' : 'dark')}
            style={[
              styles.toolbarPill,
              {
                backgroundColor: isDark ? '#151122' : '#FFFDF9',
                borderColor: theme.border,
              },
            ]}
          >
            <Ionicons
              name={isDark ? 'sunny' : 'moon'}
              size={13}
              color={isDark ? '#FBBF24' : '#F59E0B'}
            />
            <Text style={[styles.toolbarPillText, { color: theme.textPrimary }]}>
              {isDark ? 'Light' : 'Dark'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Phone Bezel */}
      <View
        style={[
          styles.phoneOuter,
          {
            width: frameDimensions.width + 18,
            height: frameDimensions.height + 18,
            borderColor: isDark ? '#352C4E' : '#1F2937',
          },
        ]}
      >
        <View
          style={[
            styles.phoneInner,
            {
              width: frameDimensions.width,
              height: frameDimensions.height,
              backgroundColor: theme.background,
            },
          ]}
        >
          {/* iOS 18 Status Bar + Dynamic Island */}
          <View style={styles.iosStatusBar}>
            <Text style={[styles.statusTime, { color: theme.textPrimary }]}>
              9:41
            </Text>

            <View
              style={[
                styles.dynamicIsland,
                isPlaying && styles.dynamicIslandActive,
              ]}
            >
              {isPlaying && currentItem ? (
                <View style={styles.islandContent}>
                  <Ionicons name="musical-note" size={11} color="#FDE68A" />
                  <Text numberOfLines={1} style={styles.islandText}>
                    {currentItem.artworkTitle}
                  </Text>
                  <View style={styles.islandWave}>
                    <View style={[styles.waveBar, { height: 7 }]} />
                    <View style={[styles.waveBar, { height: 11 }]} />
                    <View style={[styles.waveBar, { height: 5 }]} />
                  </View>
                </View>
              ) : (
                <View style={styles.islandIdleRow}>
                  <View style={styles.islandBadge}>
                    <Ionicons name="book" size={9} color="#FDE68A" />
                  </View>
                  <View style={styles.islandDots}>
                    <View style={styles.islandRedDot} />
                    <View style={styles.islandRedDotSmall} />
                  </View>
                </View>
              )}
            </View>

            <View style={styles.statusIcons}>
              <Ionicons name="cellular" size={13} color={theme.textPrimary} />
              <Ionicons name="wifi" size={13} color={theme.textPrimary} />
              <Ionicons name="battery-full" size={15} color={theme.textPrimary} />
            </View>
          </View>

          {/* App Root */}
          <View style={styles.appViewport}>{children}</View>

          {/* Home Indicator */}
          <View pointerEvents="none" style={styles.homeIndicatorWrap}>
            <View
              style={[
                styles.homeIndicator,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.42)'
                    : 'rgba(0,0,0,0.28)',
                },
              ]}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
  },
  desktopBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    width: '100%',
    maxWidth: 420,
  },
  toolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appIconBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarBrand: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  toolbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolbarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  toolbarPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  phoneOuter: {
    borderRadius: 50,
    backgroundColor: '#111113',
    padding: 9,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 18 },
    elevation: 16,
  },
  phoneInner: {
    borderRadius: 42,
    overflow: 'hidden',
    position: 'relative',
  },
  iosStatusBar: {
    height: 44,
    paddingHorizontal: 24,
    paddingTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 50,
  },
  statusTime: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    width: 44,
  },
  dynamicIsland: {
    width: 114,
    height: 28,
    borderRadius: 16,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  dynamicIslandActive: {
    width: 152,
  },
  islandIdleRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  islandBadge: {
    width: 16,
    height: 16,
    borderRadius: 4,
    backgroundColor: '#7C2D12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  islandDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  islandRedDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FA243C',
  },
  islandRedDotSmall: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FA243C',
    opacity: 0.6,
  },
  islandContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  islandText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    maxWidth: 92,
  },
  islandWave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  waveBar: {
    width: 2,
    borderRadius: 1,
    backgroundColor: '#FA2D48',
  },
  statusIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    width: 56,
    justifyContent: 'flex-end',
  },
  appViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  homeIndicatorWrap: {
    position: 'absolute',
    bottom: 6,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  homeIndicator: {
    width: 132,
    height: 4.5,
    borderRadius: 3,
  },
});
