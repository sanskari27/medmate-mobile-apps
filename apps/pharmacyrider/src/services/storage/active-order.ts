import * as SecureStore from 'expo-secure-store';

import type { KeyValue } from './session-store';

const ACTIVE_ORDER_KEY = 'medmate.rider.activeOrder';

export type ActiveOrderStore = {
  read: () => Promise<string | null>;
  write: (orderId: string) => Promise<void>;
  clear: () => Promise<void>;
};

export function createActiveOrderStore(kv: KeyValue): ActiveOrderStore {
  return {
    async read() {
      const raw = await kv.getItem(ACTIVE_ORDER_KEY);
      if (!raw) return null;
      const orderId = raw.trim();
      return orderId.length === 0 ? null : orderId;
    },
    async write(orderId) {
      await kv.setItem(ACTIVE_ORDER_KEY, orderId);
    },
    async clear() {
      await kv.deleteItem(ACTIVE_ORDER_KEY);
    },
  };
}

export const secureActiveOrder = createActiveOrderStore({
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  deleteItem: (key) => SecureStore.deleteItemAsync(key),
});
