import type { StyleProp, ViewStyle } from 'react-native';

export function trackingPressStyle(
  base: StyleProp<ViewStyle>,
  state: { pressed: boolean },
): StyleProp<ViewStyle> {
  return [base, { opacity: state.pressed ? 0.72 : 1 }];
}
