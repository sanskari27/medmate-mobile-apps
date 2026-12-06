import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, type KeyboardEvent } from 'react-native';

export function composerPadding(keyboard: number, safeBottom: number): number {
  if (keyboard > 0) return 8;
  return safeBottom + 8;
}

export function keyboardOverlap(windowHeight: number, screenY: number, height: number): number {
  if (screenY > 0) return Math.max(0, windowHeight - screenY);
  return Math.max(0, height);
}

export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    function show(event: KeyboardEvent) {
      const frame = event.endCoordinates;
      setInset(keyboardOverlap(Dimensions.get('window').height, frame.screenY, frame.height));
    }
    function hide() {
      setInset(0);
    }
    const willShow = Keyboard.addListener('keyboardWillShow', show);
    const willHide = Keyboard.addListener('keyboardWillHide', hide);
    const didShow = Keyboard.addListener('keyboardDidShow', show);
    const didHide = Keyboard.addListener('keyboardDidHide', hide);
    return () => {
      willShow.remove();
      willHide.remove();
      didShow.remove();
      didHide.remove();
    };
  }, []);
  return inset;
}
