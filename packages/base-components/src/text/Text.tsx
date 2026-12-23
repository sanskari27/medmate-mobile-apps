import {
  PixelRatio,
  Platform,
  Text as RNText,
  type TextProps as RNTextProps,
  type TextStyle,
} from 'react-native';
import { clampFontScale, cn, fontFamily } from '@medmate/theme';

import { resolvePlatformKey } from '../platform/platform';
import { useTheme } from '../theme/theme';
import { resolveType, type TextVariant } from './resolve-type';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  color?: string;
  className?: string;
};

export function Text({ variant = 'body', color, className, style, children, ...rest }: TextProps) {
  const { semantic } = useTheme();
  const metrics = resolveType(
    variant,
    resolvePlatformKey(Platform.OS, process.env.EXPO_PUBLIC_PLATFORM),
  );
  const scale = clampFontScale(PixelRatio.getFontScale());
  const typeStyle: TextStyle = {
    fontSize: metrics.fontSize * scale,
    lineHeight: metrics.lineHeight * scale,
    fontFamily: fontFamily[metrics.fontWeight],
    letterSpacing: metrics.letterSpacing * scale,
    textTransform: metrics.textTransform,
    color: color ?? semantic.text,
    // Android can draw a line slightly wider than it measured it, which wraps the last word out of
    // sight. One spare point keeps it on the line.
    paddingEnd: Platform.OS === 'android' ? 1 : undefined,
  };

  return (
    <RNText {...rest} allowFontScaling={false} className={cn(className)} style={[typeStyle, style]}>
      {children}
    </RNText>
  );
}
