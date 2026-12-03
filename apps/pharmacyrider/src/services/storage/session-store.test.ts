import { createMemorySessionStore, createSessionStore } from './session-store';
import type { Session } from '../../features/auth/types/auth';

const session: Session = {
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresIn: 900,
  account: {
    id: 'account-1',
    accountType: 'rider',
    phone: '+919876543210',
    email: null,
    displayName: null,
    pharmacyId: null,
    pharmacyRole: null,
    verificationStatus: null,
    subtypes: [],
    permissions: [],
    pinSetupRequired: false,
    disabled: false,
  },
};

describe('session store', () => {
  it('round-trips a session in memory and drops a value that is not one', async () => {
    const store = createMemorySessionStore();
    expect(await store.read()).toBeNull();
    await store.write(session);
    expect(await store.read()).toMatchObject({ accessToken: 'access' });
    await store.clear();
    expect(await store.read()).toBeNull();

    const items = new Map<string, string>([['medmate.rider.session', '{']]);
    const broken = createSessionStore({
      getItem: async (key) => items.get(key) ?? null,
      setItem: async (key, value) => {
        items.set(key, value);
      },
      deleteItem: async (key) => {
        items.delete(key);
      },
    });
    expect(await broken.read()).toBeNull();
    items.set('medmate.rider.session', JSON.stringify({ accessToken: 1 }));
    expect(await broken.read()).toBeNull();
  });
});
