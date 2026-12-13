import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RepeatMode } from '../../store/useAppStore';

interface AudioControlsProps {
  isPlaying: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
}

export function AudioControls({
  isPlaying,
  isShuffled,
  repeatMode,
  onPlayPause,
  onNext,
  onPrev,
  onToggleShuffle,
  onCycleRepeat,
}: AudioControlsProps) {
  return (
    <View style={styles.wrap}>
      {/* Main Transport Row */}
      <View style={styles.transportRow}>
        <Pressable
          onPress={onToggleShuffle}
          hitSlop={10}
          style={styles.secondaryBtn}
        >
          <Ionicons
            name="shuffle"
            size={21}
            color={isShuffled ? '#FFFFFF' : 'rgba(255,255,255,0.48)'}
          />
          {isShuffled ? <View style={styles.activeDot} /> : null}
        </Pressable>

        <Pressable
          onPress={onPrev}
          hitSlop={10}
          style={({ pressed }) => [
            styles.skipBtn,
            pressed && { opacity: 0.65, transform: [{ scale: 0.94 }] },
          ]}
        >
          <Ionicons name="play-back" size={32} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={onPlayPause}
          style={({ pressed }) => [
            styles.playBtn,
            pressed && { transform: [{ scale: 0.93 }], opacity: 0.9 },
          ]}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={34}
            color="#111111"
            style={!isPlaying ? { marginLeft: 3 } : undefined}
          />
        </Pressable>

        <Pressable
          onPress={onNext}
          hitSlop={10}
          style={({ pressed }) => [
            styles.skipBtn,
            pressed && { opacity: 0.65, transform: [{ scale: 0.94 }] },
          ]}
        >
          <Ionicons name="play-forward" size={32} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={onCycleRepeat}
          hitSlop={10}
          style={styles.secondaryBtn}
        >
          <Ionicons
            name="repeat"
            size={21}
            color={repeatMode !== 'off' ? '#FFFFFF' : 'rgba(255,255,255,0.48)'}
          />
          {repeatMode === 'one' ? (
            <Text style={styles.repeatOne}>1</Text>
          ) : repeatMode === 'all' ? (
            <View style={styles.activeDot} />
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    marginTop: 8,
    marginBottom: 4,
  },
  transportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  secondaryBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    marginTop: 2,
  },
  repeatOne: {
    position: 'absolute',
    bottom: 2,
    right: 4,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  skipBtn: {
    padding: 8,
  },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFFDF9',
    borderWidth: 2,
    borderColor: 'rgba(253, 230, 138, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
});
