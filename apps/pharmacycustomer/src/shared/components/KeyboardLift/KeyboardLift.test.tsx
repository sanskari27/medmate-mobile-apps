import { act, fireEvent, render } from '@testing-library/react-native';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, Text } from 'react-native';

import { KeyboardLift } from './KeyboardLift';

describe('KeyboardLift', () => {
  const os = Platform.OS;
  const listeners: Record<string, (event?: unknown) => void> = {};
  const remove = jest.fn();

  beforeEach(() => {
    jest.spyOn(Keyboard, 'metrics').mockReturnValue(undefined);
    jest.spyOn(Keyboard, 'addListener').mockImplementation((name, listener) => {
      listeners[name] = listener as (event?: unknown) => void;
      return { remove } as never;
    });
  });

  afterEach(() => {
    Platform.OS = os;
    jest.restoreAllMocks();
  });

  function lifted() {
    const view = render(
      <KeyboardLift>
        <Text>Save</Text>
      </KeyboardLift>,
    );
    fireEvent(view.getByTestId('keyboard-lift'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 800 } },
    });
    const padding = () =>
      StyleSheet.flatten(view.getByTestId('keyboard-lift').props.style).paddingBottom;
    return { view, padding };
  }

  it('lifts on Android while the keyboard is open and leaves no gap after it closes', () => {
    Platform.OS = 'android';
    const { view, padding } = lifted();
    expect(view.getByText('Save')).toBeTruthy();
    expect(padding()).toBe(0);
    act(() => listeners.keyboardDidShow({ endCoordinates: { screenY: 540 } }));
    expect(padding()).toBe(260);
    act(() => listeners.keyboardDidHide());
    expect(padding()).toBe(0);
    view.unmount();
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it('lifts on Android when the previous screen left the keyboard open', () => {
    Platform.OS = 'android';
    jest
      .spyOn(Keyboard, 'metrics')
      .mockReturnValue({ screenX: 0, screenY: 540, width: 360, height: 260 });
    expect(lifted().padding()).toBe(260);
  });

  it('leaves iOS to the native view', () => {
    Platform.OS = 'ios';
    const view = render(
      <KeyboardLift>
        <Text>Save</Text>
      </KeyboardLift>,
    );
    expect(view.UNSAFE_getByType(KeyboardAvoidingView).props.behavior).toBe('padding');
  });
});
