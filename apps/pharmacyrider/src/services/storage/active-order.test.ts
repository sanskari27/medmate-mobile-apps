import { createActiveOrderStore, secureActiveOrder } from './active-order';
import type { KeyValue } from './session-store';

function memory(): KeyValue {
  const items = new Map<string, string>();
  return {
    async getItem(key) {
      return items.get(key) ?? null;
    },
    async setItem(key, value) {
      items.set(key, value);
    },
    async deleteItem(key) {
      items.delete(key);
    },
  };
}

describe('active order store', () => {
  afterEach(async () => {
    await secureActiveOrder.clear();
  });

  it('keeps the assigned order id and drops a blank value', async () => {
    const store = createActiveOrderStore(memory());
    expect(await store.read()).toBeNull();
    await store.write('order-1');
    expect(await store.read()).toBe('order-1');
    await store.clear();
    expect(await store.read()).toBeNull();

    const blank = createActiveOrderStore({
      ...memory(),
      async getItem() {
        return '  ';
      },
    });
    expect(await blank.read()).toBeNull();

    await secureActiveOrder.write('order-2');
    expect(await secureActiveOrder.read()).toBe('order-2');
    await secureActiveOrder.clear();
    expect(await secureActiveOrder.read()).toBeNull();
  });
});
