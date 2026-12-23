import { useEffect, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export type KeyboardLiftProps = { children: ReactNode; style?: StyleProp<ViewStyle> };

/**
 * Keeps a screen above the keyboard. On Android, KeyboardAvoidingView keeps a gap after the keyboard
 * closes edge to edge, and misses a keyboard the previous screen left open, so the lift is measured
 * here instead.
 */
export function KeyboardLift({ children, style }: KeyboardLiftProps) {
  if (Platform.OS === 'ios') {
    return (
      <KeyboardAvoidingView behavior="padding" style={style}>
        {children}
      </KeyboardAvoidingView>
    );
  }
  return <AndroidLift style={style}>{children}</AndroidLift>;
}

function AndroidLift({ children, style }: KeyboardLiftProps) {
  const [keyboardTop, setKeyboardTop] = useState(() => Keyboard.metrics()?.screenY ?? Infinity);
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', (event) =>
      setKeyboardTop(event.endCoordinates.screenY),
    );
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboardTop(Infinity));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return (
    <View
      testID="keyboard-lift"
      style={[style, { paddingBottom: Math.max(bottom - keyboardTop, 0) }]}
      onLayout={({ nativeEvent: { layout } }) => setBottom(layout.y + layout.height)}
    >
      {children}
    </View>
  );
}
