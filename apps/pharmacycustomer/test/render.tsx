import { render, type RenderOptions } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

import type { AddressApi } from '../src/features/address/api/address.api';
import { initialAddressState } from '../src/features/address/store/address.slice';
import type { AuthApi } from '../src/features/auth/api/auth.api';
import type { CareApi } from '../src/features/care/api/care.api';
import { initialCareState } from '../src/features/care/store/care.slice';
import type {
  DosageBoard,
  FamilyMember,
  Medicine,
  Prescription,
  ProductDetail,
} from '../src/features/care/types/care';
import type { HomeApi } from '../src/features/home/api/home.api';
import { initialHomeState } from '../src/features/home/store/home.slice';
import type { CartDetail, CartLine } from '../src/features/home/types/cart-detail';
import type { CustomerOrder, CustomerOrderList } from '../src/features/home/types/order-detail';
import { emptyCartDetail } from '../src/features/home/utils/cart-detail';
import type { ProfileApi } from '../src/features/profile/api/profile.api';
import { initialProfileState } from '../src/features/profile/store/profile.slice';
import type { CustomerProfile, PrivacySettings } from '../src/features/profile/types/profile';
import {
  initialAuthState,
  type AppExtra,
  type AuthState,
} from '../src/features/auth/store/auth.slice';
import { createDoseAlarmService, type DoseAlarmService } from '../src/services/notifications';
import { createMemorySessionStore, type SessionStore } from '../src/services/storage/session-store';
import type { RootState } from '../src/store/root.reducer';
import { createAppStore, type AppStore } from '../src/store/store';
import { addressFixture } from './address-fixture';
import { sessionFixture } from './session-fixture';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export function idleAuthApi(overrides: Partial<AuthApi> = {}): AuthApi {
  return {
    sendOtp: jest.fn(async () => 'otp' as const),
    verifyOtp: jest.fn(async () => sessionFixture()),
    refresh: jest.fn(async () => sessionFixture()),
    signOut: jest.fn(async () => undefined),
    ...overrides,
  };
}

export function idleAddressApi(overrides: Partial<AddressApi> = {}): AddressApi {
  return {
    list: jest.fn(async () => []),
    create: jest.fn(async () => addressFixture({ selected: true })),
    update: jest.fn(async () => addressFixture({ selected: true })),
    select: jest.fn(async () => addressFixture({ selected: true })),
    ...overrides,
  };
}

const careMember: FamilyMember = {
  id: 'self',
  displayName: 'Priya',
  relation: 'self',
  ageYears: 34,
  birthday: null,
  conditions: [],
  allergies: [],
  mobile: null,
  consent: true,
  medicineCount: 0,
  dosesTakenToday: 0,
  dosesToday: 0,
};

const careBoard: DosageBoard = {
  date: '2026-11-30',
  today: '2026-11-30',
  memberId: null,
  people: [{ id: 'self', name: 'Priya', relation: 'self' }],
  progress: { taken: 0, total: 0, percent: 0, next: null },
  week: [
    {
      date: '2026-11-30',
      weekday: 'Mon',
      day: 30,
      complete: false,
      today: true,
      selected: true,
      percent: 0,
      total: 0,
    },
  ],
  lowStock: null,
  groups: [],
  medicines: [],
  prescriptionId: null,
};

const careMedicine: Medicine = {
  id: 'med',
  memberId: 'self',
  productId: null,
  name: 'Telma',
  doseAmount: 1,
  doseUnit: 'tablet',
  food: 'after',
  weekdays: '1111111',
  startsOn: '2026-11-30',
  endsOn: null,
  stockUnits: 4,
  unitsPerDose: 1,
  reminders: true,
  note: null,
  times: ['08:00'],
  supplyDays: 4,
};

const carePrescription: Prescription = {
  id: 'rx',
  source: 'MedMate doctor',
  issuedOn: '2026-11-30',
  lines: [],
};

export const idleProduct: ProductDetail = {
  productId: 'MOOV1',
  name: 'Moov',
  marketerName: null,
  pack: null,
  productForm: null,
  composition: null,
  rxRequired: false,
  categories: [],
  images: [],
  introduction: null,
  benefits: null,
  howToUse: null,
  ifMiss: null,
  storage: null,
  mrp: null,
  uses: [],
  sideEffects: [],
  safety: [],
  questions: [],
  offers: [],
  similar: [],
};

export function idleCareApi(overrides: Partial<CareApi> = {}): CareApi {
  return {
    dosage: jest.fn(async () => careBoard),
    markDose: jest.fn(async () => undefined),
    family: jest.fn(async () => ({ today: '2026-11-30', members: [careMember] })),
    createMember: jest.fn(async () => careMember),
    updateMember: jest.fn(async () => careMember),
    medicine: jest.fn(async () => careMedicine),
    createMedicine: jest.fn(async () => careMedicine),
    updateMedicine: jest.fn(async () => careMedicine),
    completeMedicine: jest.fn(async () => careMedicine),
    prescriptions: jest.fn(async () => []),
    prescription: jest.fn(async () => carePrescription),
    schedule: jest.fn(async () => 1),
    search: jest.fn(async () => []),
    browse: jest.fn(async () => ({ items: [], total: 0 })),
    product: jest.fn(async () => idleProduct),
    refill: jest.fn(async () => undefined),
    ...overrides,
  };
}

export const idleProfile: CustomerProfile = {
  displayName: '',
  email: null,
  birthday: null,
  gender: null,
  bloodGroup: null,
  allergies: [],
  allergyNote: null,
  emergencyName: null,
  emergencyPhone: null,
};

export const idlePrivacy: PrivacySettings = {
  permissions: {
    location: false,
    notifications: false,
    camera: false,
  },
  consents: { health: true, usage: false, offers: false, payments: false },
};

export function idleProfileApi(overrides: Partial<ProfileApi> = {}): ProfileApi {
  return {
    read: jest.fn(async () => idleProfile),
    save: jest.fn(async () => idleProfile),
    remove: jest.fn(async () => undefined),
    registerInterest: jest.fn(async () => 'interest-1'),
    readPrivacy: jest.fn(async () => idlePrivacy),
    savePrivacy: jest.fn(async (_token, settings) => settings),
    ...overrides,
  };
}

export function orderListPayload(orders: CustomerOrder[] = []): CustomerOrderList {
  let active = 0;
  for (const order of orders) {
    if (order.status !== 'DELIVERED' && order.status !== 'CANCELLED') active += 1;
  }
  return {
    orders,
    stats: { orders: orders.length, active, spentOnDelivered: '0.00' },
  };
}

/** A cart in memory, ten rupees an item. Lines come back in the order they were first added. */
function memoryCart() {
  const lines = new Map<string, CartLine>();
  const read = (): CartDetail => ({
    ...emptyCartDetail,
    lines: [...lines.values()],
    totals: {
      ...emptyCartDetail.totals,
      merchandise: [...lines.values()]
        .reduce((sum, line) => sum + Number(line.lineTotal), 0)
        .toFixed(2),
    },
  });
  return {
    read,
    set(productId: string, qty: number) {
      lines.set(productId, {
        productId,
        name: productId,
        image: null,
        qty,
        assignedPharmacyId: 'pharmacy-1',
        onlineMrp: '10.00',
        onlinePrice: '10.00',
        lineTotal: (qty * 10).toFixed(2),
        available: true,
        requiresPrescription: false,
      });
      return read();
    },
    remove(productId: string) {
      lines.delete(productId);
      return read();
    },
  };
}

export function idleHomeApi(overrides: Partial<HomeApi> = {}): HomeApi {
  const cart = memoryCart();
  return {
    listSections: jest.fn(async () => []),
    listNearby: jest.fn(async () => []),
    listCoupons: jest.fn(async () => []),
    readWallet: jest.fn(async () => ({ balance: 0, referralCode: 'ABCD2345', referrerCode: null })),
    shelf: jest.fn(async () => ({ categories: [], items: [], page: 1, size: 0, total: 0 })),
    storeCoupons: jest.fn(async () => []),
    readCart: jest.fn(async () => ({ lineCount: 0, couponCode: null, couponProblem: null })),
    applyCoupon: jest.fn(async () => ({ lineCount: 0, couponCode: null, couponProblem: null })),
    readCartDetail: jest.fn(async () => cart.read()),
    updateLine: jest.fn(async (_token: string, productId: string, qty: number) =>
      cart.set(productId, qty),
    ),
    removeLine: jest.fn(async (_token: string, productId: string) => cart.remove(productId)),
    choosePharmacies: jest.fn(async () => emptyCartDetail),
    setDeliveryType: jest.fn(async () => emptyCartDetail),
    setPaymentMethod: jest.fn(async () => emptyCartDetail),
    applyCartCoupon: jest.fn(async () => emptyCartDetail),
    clearCoupon: jest.fn(async () => emptyCartDetail),
    attachPrescription: jest.fn(async () => emptyCartDetail),
    checkout: jest.fn(
      async () => ({ id: 'order-1', status: 'CONFIRMATION_PENDING', payable: '0.00' }) as never,
    ),
    listOrders: jest.fn(async () => orderListPayload()),
    getOrder: jest.fn(async () => {
      throw new Error('Order was not found');
    }),
    cancelOrder: jest.fn(async () => {
      throw new Error('Order was not found');
    }),
    confirmPayment: jest.fn(async () => {
      throw new Error('Order was not found');
    }),
    reopenPayment: jest.fn(async () => {
      throw new Error('Order was not found');
    }),
    ...overrides,
  };
}

export function idleDoseAlarms(overrides: Partial<DoseAlarmService> = {}): DoseAlarmService {
  return {
    ...createDoseAlarmService(),
    ensureReady: jest.fn(async () => 'unavailable' as const),
    replace: jest.fn(async () => undefined),
    cancelAll: jest.fn(async () => undefined),
    openedApp: jest.fn(() => false),
    listenTap: jest.fn(() => () => undefined),
    ...overrides,
  };
}

export function testExtra(
  authApi: AuthApi,
  sessionStore: SessionStore,
  addressApi: AddressApi = idleAddressApi(),
  homeApi: HomeApi = idleHomeApi(),
  careApi: CareApi = idleCareApi(),
  profileApi: ProfileApi = idleProfileApi(),
  doseAlarms: DoseAlarmService = idleDoseAlarms(),
): AppExtra {
  return { authApi, sessionStore, addressApi, homeApi, careApi, profileApi, doseAlarms };
}

export function signedOutState(phone = ''): RootState {
  return {
    auth: { ...initialAuthState, status: 'signedOut', phone },
    address: initialAddressState,
    home: initialHomeState,
    care: initialCareState,
    profile: initialProfileState,
  };
}

export function signedInState(phone = '9876543210'): RootState {
  return {
    auth: {
      ...initialAuthState,
      status: 'signedIn',
      phone,
      termsAccepted: true,
      session: sessionFixture(),
    },
    address: initialAddressState,
    home: initialHomeState,
    care: initialCareState,
    profile: initialProfileState,
  };
}

export function renderWithStore(
  ui: ReactElement,
  options?: {
    authApi?: AuthApi;
    addressApi?: AddressApi;
    homeApi?: HomeApi;
    careApi?: CareApi;
    profileApi?: ProfileApi;
    sessionStore?: SessionStore;
    preloadedState?: RootState;
    renderOptions?: RenderOptions;
  },
) {
  const sessionStore = options?.sessionStore ?? createMemorySessionStore();
  const authApi = options?.authApi ?? idleAuthApi();
  const addressApi = options?.addressApi ?? idleAddressApi();
  const homeApi = options?.homeApi ?? idleHomeApi();
  const careApi = options?.careApi ?? idleCareApi();
  const profileApi = options?.profileApi ?? idleProfileApi();
  const store = createAppStore(
    testExtra(authApi, sessionStore, addressApi, homeApi, careApi, profileApi),
    options?.preloadedState,
  );
  const view = render(
    <SafeAreaProvider initialMetrics={metrics}>
      <Provider store={store}>{ui}</Provider>
    </SafeAreaProvider>,
    options?.renderOptions,
  );
  return { store, authApi, addressApi, homeApi, careApi, profileApi, sessionStore, ...view };
}

export function storeWrapper(store: AppStore) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

export function authState(overrides: Partial<AuthState> = {}): AuthState {
  return { ...initialAuthState, ...overrides };
}
