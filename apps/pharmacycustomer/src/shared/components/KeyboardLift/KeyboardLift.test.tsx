import { act, render } from '@testing-library/react-native';
import { Keyboard, KeyboardAvoidingView, Platform, Text } from 'react-native';

import { KeyboardLift } from './KeyboardLift';

describe('KeyboardLift', () => {
  const os = Platform.OS;
  const listeners: Record<string, () => void> = {};
  const remove = jest.fn();

  beforeEach(() => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    jest.spyOn(Keyboard, 'addListener').mockImplementation((name, listener) => {
      listeners[name] = listener as () => void;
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
    return { view, enabled: () => view.UNSAFE_getByType(KeyboardAvoidingView).props.enabled };
  }

  it('drops the padding on Android once the keyboard closes', () => {
    Platform.OS = 'android';
    const { view, enabled } = lifted();
    expect(view.getByText('Save')).toBeTruthy();
    expect(enabled()).toBe(false);
    act(() => listeners.keyboardDidShow());
    expect(enabled()).toBe(true);
    act(() => listeners.keyboardDidHide());
    expect(enabled()).toBe(false);
    view.unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('leaves iOS to the native view', () => {
    Platform.OS = 'ios';
    expect(lifted().enabled()).toBe(true);
  });
});
