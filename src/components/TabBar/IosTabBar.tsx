import React, { ComponentProps, ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/useTheme';
import { LAYOUT } from '../../theme/tokens';
import { MiniPlayer } from './MiniPlayer';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

interface IosTabBarProps extends TabBarProps {
  blurTarget?: React.RefObject<ComponentRef<typeof View> | null>;
}

const TAB_CONFIG: Record<
  string,
  { label: string; activeIcon: keyof typeof Ionicons.glyphMap; inactiveIcon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: 'Home', activeIcon: 'home', inactiveIcon: 'home-outline' },
  new: {
    label: 'Bhagwat Geeta',
    activeIcon: 'book',
    inactiveIcon: 'book-outline',
  },
  radio: { label: 'Radio', activeIcon: 'radio', inactiveIcon: 'radio-outline' },
  library: {
    label: 'Bhajan',
    activeIcon: 'musical-notes',
    inactiveIcon: 'musical-notes-outline',
  },
  search: { label: 'Search', activeIcon: 'search', inactiveIcon: 'search-outline' },
};

export function IosTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  blurTarget,
}: IosTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = Platform.OS === 'web' ? 14 : Math.max(insets.bottom, 8);
  const barHeight = LAYOUT.tabBarHeight + bottomPad;

  return (
    <>
      <MiniPlayer bottomOffset={barHeight} blurTarget={blurTarget} />

      <View
        style={[
          styles.tabBarOuter,
          {
            height: barHeight,
            paddingBottom: bottomPad,
            borderTopColor: theme.border,
          },
        ]}
      >
        <BlurView
          intensity={88}
          tint={theme.mode}
          blurTarget={blurTarget}
          blurMethod={Platform.OS === 'android' && blurTarget ? 'dimezisBlurView' : undefined}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.surfaceGlass },
          ]}
        />

        <View style={styles.tabsRow}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const cfg = TAB_CONFIG[route.name] ?? {
              label: options.title ?? route.name,
              activeIcon: 'ellipse',
              inactiveIcon: 'ellipse-outline',
            };

            const onPress = () => {
              if (Platform.OS !== 'web') {
                void Haptics.selectionAsync();
              }
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                onPress={onPress}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.activeTopLine,
                    {
                      backgroundColor: isFocused ? theme.accent : 'transparent',
                    },
                  ]}
                />
                <View
                  style={[
                    styles.iconPill,
                    isFocused && { backgroundColor: theme.accentSoft },
                  ]}
                >
                  <Ionicons
                    name={isFocused ? cfg.activeIcon : cfg.inactiveIcon}
                    size={20}
                    color={isFocused ? theme.accent : theme.tabInactive}
                  />
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  style={[
                    styles.tabLabel,
                    {
                      color: isFocused ? theme.accent : theme.tabInactive,
                      fontWeight: isFocused ? '700' : '500',
                    },
                  ]}
                >
                  {cfg.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    zIndex: 35,
  },
  tabsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 2,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    gap: 2,
  },
  activeTopLine: {
    width: 24,
    height: 2.5,
    borderRadius: 2,
    marginBottom: 2,
  },
  iconPill: {
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.1,
    textAlign: 'center',
  },
});
