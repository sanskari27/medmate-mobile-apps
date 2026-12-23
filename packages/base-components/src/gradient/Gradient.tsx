import { useId, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { gradients, type GradientToken, type Theme } from '@medmate/theme';

import { useTheme } from '../theme/theme';

export function gradientStops(
  token: GradientToken,
  colors: readonly string[] | undefined,
  source: Theme['gradients'] = gradients,
): readonly string[] {
  return colors ?? source[token].colors;
}

export function stopOffset(index: number, count: number): number {
  return index / Math.max(count - 1, 1);
}

export function Gradient({
  token = 'art',
  colors,
  radius = 0,
  style,
  children,
}: {
  token?: GradientToken;
  colors?: readonly string[];
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const id = useId().replace(/:/g, '');
  const stops = gradientStops(token, colors, useTheme().gradients);
  const [box, setBox] = useState({ width: 0, height: 0 });

  function measure(event: LayoutChangeEvent): void {
    const { width, height } = event.nativeEvent.layout;
    setBox((current) =>
      current.width === width && current.height === height ? current : { width, height },
    );
  }

  return (
    <View
      onLayout={measure}
      style={[{ overflow: 'hidden', borderRadius: radius, backgroundColor: stops[0] }, style]}
    >
      {box.height > 0 ? (
        <Svg
          width={box.width}
          height={box.height}
          style={StyleSheet.absoluteFill}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
              {stops.map((color, index) => (
                <Stop
                  key={`${id}-${index}`}
                  offset={stopOffset(index, stops.length)}
                  stopColor={color}
                />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={box.width} height={box.height} fill={`url(#${id})`} />
        </Svg>
      ) : null}
      {children}
    </View>
  );
}
