import React, { ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { LAYOUT } from '../../theme/tokens';
import { audioEngine } from '../../audio/audioEngine';
import { MiniEqualizerBars } from '../Common/SacredAtmosphere';

interface MiniPlayerProps {
  bottomOffset: number;
  blurTarget?: React.RefObject<ComponentRef<typeof View> | null>;
}

export function MiniPlayer({ bottomOffset, blurTarget }: MiniPlayerProps) {
  const theme = useTheme();
  const currentItem = useAppStore((s) => s.currentItem);
  const activeLyricIndex = useAppStore((s) => s.activeLyricIndex);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const playbackPhase = useAppStore((s) => s.playbackPhase);
  const narrationMode = useAppStore((s) => s.narrationMode);
  const languageMode = useAppStore((s) => s.languageMode);
  const activeTeachingLineIndex = useAppStore(
    (s) => s.activeTeachingLineIndex
  );
  const positionMs = useAppStore((s) => s.positionMs);
  const durationMs = useAppStore((s) => s.durationMs);
  const setNowPlayingOpen = useAppStore((s) => s.setNowPlayingOpen);

  if (!currentItem) {
    return null;
  }

  const activeLine = currentItem.lyrics[activeLyricIndex];
  const lineTag =
    narrationMode === 'teacher' && isPlaying
      ? `Line ${activeTeachingLineIndex + 1} • `
      : '';
  const phasePrefix =
    playbackPhase === 'meaning'
      ? `${lineTag}${languageMode !== 'sa_en' ? 'हिन्दी अर्थ' : 'Meaning'} • `
      : playbackPhase === 'reciting' && lineTag
      ? `${lineTag}Speaking • `
      : '';
  const subtitleText = activeLine?.label
    ? `${phasePrefix}${activeLine.label} • ${currentItem.subtitle}`
    : `${phasePrefix}${currentItem.subtitle}`;

  const progressPct =
    Number.isFinite(durationMs) &&
    durationMs > 0 &&
    Number.isFinite(positionMs) &&
    positionMs >= 0
      ? Math.min(100, Math.max(0, (positionMs / durationMs) * 100))
      : 0;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <View
      style={[
        styles.outerWrap,
        { bottom: bottomOffset + 8 },
      ]}
      pointerEvents="box-none"
    >
      <Pressable
        onPress={() => {
          triggerHaptic();
          setNowPlayingOpen(true);
        }}
        style={({ pressed }) => [
          styles.pill,
          {
            borderColor: isPlaying ? theme.cardRim : theme.border,
            shadowColor: isPlaying ? theme.accent : '#000',
          },
          pressed && { transform: [{ scale: 0.99 }] },
        ]}
      >
        <BlurView
          intensity={90}
          tint={theme.mode}
          blurTarget={blurTarget}
          blurMethod={Platform.OS === 'android' && blurTarget ? 'dimezisBlurView' : undefined}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.surfaceMiniPlayer },
          ]}
        />

        <View style={styles.contentRow}>
          <LinearGradient
            colors={currentItem.gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.artwork}
          >
            {isPlaying ? (
              <MiniEqualizerBars active color="#FDE68A" size="md" />
            ) : (
              <Ionicons
                name={currentItem.kind === 'bhajan' ? 'musical-note' : 'book'}
                size={17}
                color="#FDE68A"
              />
            )}
          </LinearGradient>

          <View style={styles.meta}>
            <View style={styles.titleRow}>
              <Text
                numberOfLines={1}
                style={[styles.title, { color: theme.textPrimary }]}
              >
                {currentItem.title}
              </Text>
              {playbackPhase === 'meaning' && isPlaying ? (
                <View style={[styles.phasePill, { backgroundColor: theme.goldSoft }]}>
                  <Text style={[styles.phasePillText, { color: theme.gold }]}>
                    {languageMode !== 'sa_en' ? 'हिन्दी' : 'MEANING'}
                  </Text>
                </View>
              ) : currentItem.isLive && isPlaying ? (
                <View style={[styles.phasePill, { backgroundColor: theme.accentSoft }]}>
                  <Text style={[styles.phasePillText, { color: theme.accent }]}>
                    LIVE
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={[styles.subtitle, { color: theme.textSecondary }]}
            >
              {subtitleText}
            </Text>
          </View>

          <View style={styles.controls}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                triggerHaptic();
                void audioEngine.togglePlayPause();
              }}
              hitSlop={10}
              accessibilityLabel={isPlaying ? 'Pause audio' : 'Play audio'}
              style={styles.controlBtn}
            >
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={21}
                color={theme.textPrimary}
              />
            </Pressable>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                triggerHaptic();
                void audioEngine.skipNext();
              }}
              hitSlop={10}
              accessibilityLabel="Skip to next"
              style={styles.controlBtn}
            >
              <Ionicons
                name="play-forward"
                size={20}
                color={theme.textPrimary}
              />
            </Pressable>
          </View>
        </View>

        {/* Bottom 2px live progress bar */}
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: theme.border },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${progressPct}%`,
                backgroundColor: theme.accent,
              },
            ]}
          />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    position: 'absolute',
    left: 10,
    right: 10,
    zIndex: 40,
  },
  pill: {
    height: LAYOUT.miniPlayerHeight + 4,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    flex: 1,
  },
  artwork: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  meta: {
    flex: 1,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  phasePill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  phasePillText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 4,
  },
  controlBtn: {
    padding: 4,
  },
  progressTrack: {
    height: 2.5,
    marginHorizontal: 14,
    marginBottom: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
