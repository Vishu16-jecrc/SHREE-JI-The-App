import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface LotusLogoProps {
  size?: number;
  color?: string;
  opacity?: number;
  binduColor?: string;
}

export function LotusLogo({
  size = 44,
  color = '#FFFFFF',
  opacity = 0.9,
  binduColor = '#FDE68A',
}: LotusLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Center petal */}
      <Path
        d="M32 10C26 20 26 34 32 42C38 34 38 20 32 10Z"
        fill={color}
        fillOpacity={opacity}
      />
      {/* Left inner petal */}
      <Path
        d="M32 42C22 36 16 24 18 14C25 18 30 28 32 42Z"
        fill={color}
        fillOpacity={opacity * 0.78}
      />
      {/* Right inner petal */}
      <Path
        d="M32 42C42 36 48 24 46 14C39 18 34 28 32 42Z"
        fill={color}
        fillOpacity={opacity * 0.78}
      />
      {/* Left outer petal */}
      <Path
        d="M31 44C18 42 8 34 8 24C16 24 25 32 31 44Z"
        fill={color}
        fillOpacity={opacity * 0.56}
      />
      {/* Right outer petal */}
      <Path
        d="M33 44C46 42 56 34 56 24C48 24 39 32 33 44Z"
        fill={color}
        fillOpacity={opacity * 0.56}
      />
      {/* Sacred base arc */}
      <Path
        d="M14 48C21 53 43 53 50 48"
        stroke={color}
        strokeOpacity={opacity * 0.9}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <Circle cx="32" cy="54" r="2.6" fill={binduColor} fillOpacity={Math.min(1, opacity + 0.08)} />
    </Svg>
  );
}
