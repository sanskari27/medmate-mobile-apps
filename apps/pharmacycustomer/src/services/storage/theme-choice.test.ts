import { Appearance } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { applyThemeChoice, savedThemeChoice, saveThemeChoice } from './theme-choice';

describe('theme choice', () => {
  const setColorScheme = jest.spyOn(Appearance, 'setColorScheme');

  beforeEach(() => setColorScheme.mockReset());
  afterAll(() => setColorScheme.mockRestore());

  it('follows the phone until the customer picks a side', () => {
    expect(savedThemeChoice()).toBe('system');
    applyThemeChoice('system');
    expect(setColorScheme).toHaveBeenLastCalledWith('unspecified');
  });

  it.each(['light', 'dark', 'system'] as const)('remembers %s', (choice) => {
    saveThemeChoice(choice);
    expect(savedThemeChoice()).toBe(choice);
    expect(setColorScheme).toHaveBeenCalledTimes(1);
  });

  it('follows the phone when the saved choice cannot be read', () => {
    jest.spyOn(SecureStore, 'getItem').mockImplementationOnce(() => {
      throw new Error('locked');
    });
    expect(savedThemeChoice()).toBe('system');
  });
});
