import { act, renderHook } from '@testing-library/react-native';
import { Keyboard, type KeyboardEvent } from 'react-native';

import { composerPadding, keyboardOverlap, useKeyboardInset } from './support-keyboard';

describe('support keyboard', () => {
  it('pads the composer for the keyboard or the home area', () => {
    expect(composerPadding(0, 34)).toBe(42);
    expect(composerPadding(300, 34)).toBe(8);
    expect(keyboardOverlap(800, 500, 300)).toBe(300);
    expect(keyboardOverlap(800, 900, 300)).toBe(0);
    expect(keyboardOverlap(800, 0, 280)).toBe(280);
    expect(keyboardOverlap(800, 0, -4)).toBe(0);
  });

  it('follows the keyboard and clears the inset when it hides', () => {
    const handlers = new Map<string, (event: KeyboardEvent) => void>();
    const remove = jest.fn();
    jest.spyOn(Keyboard, 'addListener').mockImplementation((type, handler) => {
      handlers.set(type, handler);
      return { remove } as unknown as ReturnType<typeof Keyboard.addListener>;
    });
    const view = renderHook(() => useKeyboardInset());
    expect(view.result.current).toBe(0);
    const frame = { height: 320, screenX: 0, screenY: 0, width: 390 };
    act(() => {
      handlers.get('keyboardWillShow')?.({
        duration: 250,
        easing: 'keyboard',
        endCoordinates: frame,
        isEventFromThisApp: true,
        startCoordinates: frame,
      });
    });
    expect(view.result.current).toBe(320);
    act(() => {
      handlers.get('keyboardDidShow')?.({
        duration: 250,
        easing: 'keyboard',
        endCoordinates: { ...frame, height: 300 },
        isEventFromThisApp: true,
        startCoordinates: frame,
      });
    });
    expect(view.result.current).toBe(300);
    act(() => {
      handlers.get('keyboardWillHide')?.({
        duration: 200,
        easing: 'keyboard',
        endCoordinates: { ...frame, height: 0 },
        isEventFromThisApp: true,
        startCoordinates: frame,
      });
    });
    expect(view.result.current).toBe(0);
    act(() => {
      handlers.get('keyboardDidHide')?.({
        duration: 200,
        easing: 'keyboard',
        endCoordinates: { ...frame, height: 0 },
        isEventFromThisApp: true,
        startCoordinates: frame,
      });
    });
    view.unmount();
    expect(remove).toHaveBeenCalledTimes(4);
    jest.mocked(Keyboard.addListener).mockRestore();
  });
});
