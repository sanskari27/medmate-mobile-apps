import { Appearance } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type ThemeChoice = 'system' | 'light' | 'dark';

const storeKey = 'theme-choice';

/** Read without waiting, so the first frame already has the right colours. */
export function savedThemeChoice(): ThemeChoice {
  try {
    const saved = SecureStore.getItem(storeKey);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function applyThemeChoice(choice: ThemeChoice): void {
  Appearance.setColorScheme(choice === 'system' ? 'unspecified' : choice);
}

export function saveThemeChoice(choice: ThemeChoice): void {
  applyThemeChoice(choice);
  void SecureStore.setItemAsync(storeKey, choice);
}
