import { useEffect, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export type KeyboardLiftProps = { children: ReactNode; style?: StyleProp<ViewStyle> };

/**
 * Keeps a screen above the keyboard. Edge to edge, Android reports the closed keyboard at a height
 * that leaves out the system bars, so KeyboardAvoidingView alone keeps a gap after it closes.
 */
export function KeyboardLift({ children, style }: KeyboardLiftProps) {
  const [open, setOpen] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return (
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'ios' || open} style={style}>
      {children}
    </KeyboardAvoidingView>
  );
}
