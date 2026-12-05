import * as SecureStore from 'expo-secure-store';

import type { KeyValue } from './session-store';

const DUTY_SINCE_KEY = 'medmate.rider.dutySince';

export type DutySinceStore = {
  read: () => Promise<number | null>;
  write: (since: number) => Promise<void>;
  clear: () => Promise<void>;
};

export function createDutySinceStore(kv: KeyValue): DutySinceStore {
  return {
    async read() {
      const raw = await kv.getItem(DUTY_SINCE_KEY);
      if (!raw) return null;
      const time = Date.parse(raw);
      return Number.isFinite(time) ? time : null;
    },
    async write(since) {
      await kv.setItem(DUTY_SINCE_KEY, new Date(since).toISOString());
    },
    async clear() {
      await kv.deleteItem(DUTY_SINCE_KEY);
    },
  };
}

export const secureDutySince = createDutySinceStore({
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  deleteItem: (key) => SecureStore.deleteItemAsync(key),
});
