import React, { useCallback, useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { formatDurationMs } from '../../audio/useSyncLyrics';
import { audioEngine } from '../../audio/audioEngine';
import { PlaybackSpeed } from '../../data/types';

interface PlaybackScrubberProps {
  positionMs: number;
  durationMs: number;
  playbackSpeed: PlaybackSpeed;
  isLive?: boolean;
}

const SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

export function PlaybackScrubber({
  positionMs,
  durationMs,
  playbackSpeed,
  isLive = false,
}: PlaybackScrubberProps) {
  const [trackWidth, setTrackWidth] = useState(280);
  const [dragRatio, setDragRatio] = useState<number | null>(null);

  const safeDuration = Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 1;
  const safePosition = Number.isFinite(positionMs) && positionMs >= 0 ? positionMs : 0;

  const progress =
    dragRatio !== null
      ? dragRatio
      : Math.min(1, Math.max(0, safePosition / safeDuration));

  const displayPosMs = Math.round(progress * safeDuration);
  const remainingMs = Math.max(0, safeDuration - displayPosMs);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (Number.isFinite(w) && w > 20) {
      setTrackWidth(w);
    }
  };

  const ratioFromX = useCallback(
    (x: number) => {
      if (!Number.isFinite(x) || trackWidth <= 0) return 0;
      return Math.min(1, Math.max(0, x / trackWidth));
    },
    [trackWidth]
  );

  const commitSeekFromX = useCallback(
    (x: number) => {
      if (isLive) return;
      const r = ratioFromX(x);
      setDragRatio(null);
      void audioEngine.seekToPositionMs(Math.round(r * safeDuration));
    },
    [isLive, ratioFromX, safeDuration]
  );

  const updateDragFromX = useCallback(
    (x: number) => {
      if (isLive) return;
      setDragRatio(ratioFromX(x));
    },
    [isLive, ratioFromX]
  );

  const clearDrag = useCallback(() => {
    setDragRatio(null);
  }, []);

  const scrubGesture = useMemo(() => {
    const pan = Gesture.Pan()
      .minDistance(0)
      .onBegin((e) => {
        runOnJS(updateDragFromX)(e.x);
      })
      .onUpdate((e) => {
        runOnJS(updateDragFromX)(e.x);
      })
      .onEnd((e) => {
        runOnJS(commitSeekFromX)(e.x);
      })
      .onFinalize(() => {
        runOnJS(clearDrag)();
      });

    const tap = Gesture.Tap().onEnd((e) => {
      runOnJS(commitSeekFromX)(e.x);
    });

    return Gesture.Race(pan, tap);
  }, [clearDrag, commitSeekFromX, updateDragFromX]);

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(playbackSpeed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    audioEngine.setPlaybackSpeed(next);
  };

  return (
    <View style={styles.container}>
      <GestureDetector gesture={scrubGesture}>
        <View onLayout={onLayout} style={styles.hitArea}>
          <View pointerEvents="none" style={styles.trackBg}>
            <View
              style={[
                styles.trackFill,
                { width: isLive ? '100%' : `${progress * 100}%` },
              ]}
            />
            {!isLive ? (
              <View
                style={[
                  styles.thumb,
                  dragRatio !== null && styles.thumbActive,
                  { left: `${progress * 100}%` },
                ]}
              />
            ) : null}
          </View>
        </View>
      </GestureDetector>

      <View style={styles.timeRow}>
        <Text style={styles.timeText}>
          {isLive ? 'LIVE BROADCAST' : formatDurationMs(displayPosMs)}
        </Text>

        <Pressable onPress={cycleSpeed} style={styles.speedPill}>
          <Text style={styles.speedText}>{playbackSpeed}x</Text>
        </Pressable>

        <Text style={styles.timeText}>
          {isLive ? '24/7' : `-${formatDurationMs(remainingMs)}`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 8,
  },
  hitArea: {
    paddingVertical: 12,
    justifyContent: 'center',
  },
  trackBg: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.26)',
    position: 'relative',
    justifyContent: 'center',
  },
  trackFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#FFFBEB',
  },
  thumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    marginLeft: -6,
    shadowColor: '#FDE68A',
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  thumbActive: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginLeft: -8,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  timeText: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 11.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  speedPill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.28)',
    paddingHorizontal: 11,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  speedText: {
    color: '#FEF3C7',
    fontSize: 11,
    fontWeight: '700',
  },
});
