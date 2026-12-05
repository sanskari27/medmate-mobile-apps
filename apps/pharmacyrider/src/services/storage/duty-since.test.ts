import { createDutySinceStore, secureDutySince } from './duty-since';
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

describe('duty since store', () => {
  afterEach(async () => {
    await secureDutySince.clear();
  });

  it('keeps the instant this device went online and drops a value that is not a time', async () => {
    const store = createDutySinceStore(memory());
    expect(await store.read()).toBeNull();
    const since = Date.parse('2026-12-04T08:05:00.000Z');
    await store.write(since);
    expect(await store.read()).toBe(since);
    await store.clear();
    expect(await store.read()).toBeNull();

    const broken = createDutySinceStore({
      ...memory(),
      async getItem() {
        return 'not-a-time';
      },
    });
    expect(await broken.read()).toBeNull();

    await secureDutySince.write(since);
    expect(await secureDutySince.read()).toBe(since);
    await secureDutySince.clear();
    expect(await secureDutySince.read()).toBeNull();
  });
});
