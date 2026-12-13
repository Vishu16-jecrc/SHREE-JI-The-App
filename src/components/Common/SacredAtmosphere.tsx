import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

interface SacredMandalaBackdropProps {
  size?: number;
  color?: string;
  opacity?: number;
  rotate?: boolean;
}

const PETAL_ANGLES = [0, 30, 60, 90, 120, 150];

/**
 * Geometric Sri Yantra & 12-petal sacred mandala motif used cleanly as depth watermarks.
 */
export function SacredMandalaBackdrop({
  size = 180,
  color = '#FFFFFF',
  opacity = 0.16,
  rotate = false,
}: SacredMandalaBackdropProps) {
  const angle = useSharedValue(0);

  useEffect(() => {
    if (!rotate) {
      cancelAnimation(angle);
      angle.value = 0;
      return;
    }
    angle.value = 0;
    angle.value = withRepeat(
      withTiming(360, {
        duration: 36000,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    return () => cancelAnimation(angle);
  }, [angle, rotate]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.value}deg` }],
  }));

  return (
    <Animated.View style={animStyle} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 200 200" fill="none">
        <Circle
          cx="100"
          cy="100"
          r="92"
          stroke={color}
          strokeOpacity={opacity * 0.85}
          strokeWidth={1.1}
          strokeDasharray="4 6"
        />
        <Circle
          cx="100"
          cy="100"
          r="76"
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={1.2}
        />
        <Circle
          cx="100"
          cy="100"
          r="56"
          stroke={color}
          strokeOpacity={opacity * 0.75}
          strokeWidth={1}
        />
        <Polygon
          points="100,26 164,136 36,136"
          stroke={color}
          strokeOpacity={opacity * 0.9}
          strokeWidth={1.2}
        />
        <Polygon
          points="100,174 164,64 36,64"
          stroke={color}
          strokeOpacity={opacity * 0.9}
          strokeWidth={1.2}
        />
        {PETAL_ANGLES.map((deg) => (
          <Line
            key={deg}
            x1="100"
            y1="12"
            x2="100"
            y2="188"
            stroke={color}
            strokeOpacity={opacity * 0.42}
            strokeWidth={0.9}
            transform={`rotate(${deg} 100 100)`}
          />
        ))}
        <Circle
          cx="100"
          cy="100"
          r="6"
          fill={color}
          fillOpacity={opacity * 0.95}
        />
      </Svg>
    </Animated.View>
  );
}

interface EqualizerBarProps {
  color: string;
  height: number;
  delayMs: number;
  durationMs: number;
  active: boolean;
}

function EqualizerBar({
  color,
  height,
  delayMs,
  durationMs,
  active,
}: EqualizerBarProps) {
  const scaleY = useSharedValue(0.35);

  useEffect(() => {
    if (!active) {
      cancelAnimation(scaleY);
      scaleY.value = withTiming(0.32, { duration: 180 });
      return;
    }
    scaleY.value = withDelay(
      delayMs,
      withRepeat(
        withTiming(1, {
          duration: durationMs,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true
      )
    );
    return () => cancelAnimation(scaleY);
  }, [active, delayMs, durationMs, scaleY]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: scaleY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.eqBar,
        {
          height,
          backgroundColor: color,
        },
        barStyle,
      ]}
    />
  );
}

interface MiniEqualizerBarsProps {
  active?: boolean;
  color?: string;
  size?: 'sm' | 'md';
}

/**
 * Three-bar GPU-accelerated live playing equalizer indicator.
 */
export function MiniEqualizerBars({
  active = true,
  color = '#FFFFFF',
  size = 'sm',
}: MiniEqualizerBarsProps) {
  const maxH = size === 'md' ? 16 : 12;
  return (
    <View style={[styles.eqWrap, { height: maxH }]}>
      <EqualizerBar
        color={color}
        height={maxH}
        delayMs={0}
        durationMs={380}
        active={active}
      />
      <EqualizerBar
        color={color}
        height={maxH}
        delayMs={120}
        durationMs={440}
        active={active}
      />
      <EqualizerBar
        color={color}
        height={maxH}
        delayMs={240}
        durationMs={350}
        active={active}
      />
    </View>
  );
}

interface PulsingLiveDotProps {
  color?: string;
  size?: number;
}

/**
 * Gently pulsing live indicator dot for 24/7 radio streams.
 */
export function PulsingLiveDot({
  color = '#4ADE80',
  size = 8,
}: PulsingLiveDotProps) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1.9, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      }),
      -1,
      false
    );
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: Math.max(0, 1.9 - pulse.value) * 0.65,
  }));

  return (
    <View
      style={{
        width: size * 2,
        height: size * 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
          haloStyle,
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  eqWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  eqBar: {
    width: 2.5,
    borderRadius: 1.5,
  },
});
