import { createMemorySessionStore } from '../../../services/storage/session-store';
import { createAppStore } from '../../../store/store';
import {
  idleAuthApi,
  idleCareApi,
  signedInState,
  signedOutState,
  testExtra,
} from '../../../../test/render';
import { signOut, verifyOtp } from '../../auth/store/auth.slice';
import type { DosageBoard, FamilyMember, Medicine, Prescription } from '../types/care';
import {
  browseCatalog,
  completeMedicine,
  confirmSchedule,
  initialCareState,
  loadDosage,
  loadFamily,
  loadMedicine,
  loadPrescription,
  loadProduct,
  markDose,
  refillMedicine,
  saveMedicine,
  saveMember,
  searchMedicines,
} from './care.slice';

const board: DosageBoard = {
  date: '2026-11-30',
  today: '2026-11-30',
  memberId: null,
  people: [],
  progress: { taken: 0, total: 0, percent: 0, next: null },
  week: [],
  lowStock: null,
  groups: [],
  medicines: [],
  prescriptionId: null,
};

const person: FamilyMember = {
  id: 'm',
  displayName: 'Amma',
  relation: 'mother',
  ageYears: 62,
  birthday: null,
  conditions: [],
  allergies: [],
  mobile: null,
  consent: true,
  medicineCount: 0,
  dosesTakenToday: 0,
  dosesToday: 0,
};

const medicine: Medicine = {
  id: 'med',
  memberId: 'm',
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

const prescription: Prescription = {
  id: 'rx',
  source: 'Doctor',
  issuedOn: '2026-11-30',
  lines: [],
};

const input = {
  memberId: 'm',
  productId: null,
  name: 'Telma',
  doseAmount: 1,
  doseUnit: 'tablet' as const,
  food: 'after' as const,
  weekdays: '1111111',
  startsOn: '2026-11-30',
  endsOn: null,
  stockUnits: 4,
  reminders: true,
  note: null,
  times: ['08:00'],
};

const memberInput = {
  displayName: 'Amma',
  relation: 'mother' as const,
  ageYears: 62,
  birthday: null,
  conditions: [] as string[],
  allergies: [] as string[],
  mobile: null,
  consent: true,
};

function storeFor(careApi = idleCareApi()) {
  return createAppStore(
    testExtra(idleAuthApi(), createMemorySessionStore(), undefined, undefined, careApi),
    signedInState(),
  );
}

describe('care slice', () => {
  it('loads the board, family, medicine, and prescription, then resets on sign-in', async () => {
    const careApi = idleCareApi({
      dosage: jest.fn(async () => board),
      family: jest.fn(async () => ({ today: '2026-11-30', members: [person] })),
      medicine: jest.fn(async () => medicine),
      prescriptions: jest.fn(async () => [
        { id: 'rx', source: 'Doctor', issuedOn: '2026-11-30', open: true },
      ]),
      prescription: jest.fn(async () => prescription),
      createMember: jest.fn(async () => person),
      updateMember: jest.fn(async () => person),
      createMedicine: jest.fn(async () => medicine),
      updateMedicine: jest.fn(async () => medicine),
      schedule: jest.fn(async () => 1),
      search: jest.fn(async () => [
        {
          productId: 'CARE1',
          name: 'Telma',
          price: 10,
          image: null,
          rxRequired: false,
          marketerName: null,
          pack: null,
          productForm: null,
          composition: null,
          onlineMrp: null,
          onlinePrice: null,
        },
      ]),
      refill: jest.fn(async () => undefined),
      markDose: jest.fn(async () => undefined),
    });
    const store = storeFor(careApi);

    await store.dispatch(loadDosage({ memberId: null, date: null }));
    expect(store.getState().care.boardStatus).toBe('ready');
    await store.dispatch(markDose({ id: 'd', action: 'taken', memberId: null, date: null }));
    expect(careApi.markDose).toHaveBeenCalledWith('access', 'd', 'taken');
    await store.dispatch(completeMedicine({ id: 'med', memberId: null, date: null }));
    expect(careApi.completeMedicine).toHaveBeenCalledWith('access', 'med');
    await store.dispatch(loadFamily());
    expect(store.getState().care.familyToday).toBe('2026-11-30');
    await store.dispatch(saveMember({ id: null, input: memberInput }));
    await store.dispatch(saveMember({ id: 'm', input: memberInput }));
    expect(careApi.createMember).toHaveBeenCalled();
    expect(careApi.updateMember).toHaveBeenCalled();
    await store.dispatch(loadMedicine('med'));
    expect(store.getState().care.medicine?.name).toBe('Telma');
    await store.dispatch(saveMedicine({ id: null, input }));
    await store.dispatch(saveMedicine({ id: 'med', input }));
    await store.dispatch(loadPrescription(undefined));
    expect(store.getState().care.prescription?.id).toBe('rx');
    await store.dispatch(loadPrescription('rx'));
    await store.dispatch(confirmSchedule({ id: 'rx', memberId: 'm', lines: [] }));
    await store.dispatch(browseCatalog({ category: 'Pain', page: 1, size: 100 }));
    expect(careApi.browse).toHaveBeenCalledWith('access', 'Pain', 1, 100);
    await store.dispatch(loadProduct('MOOV1'));
    expect(careApi.product).toHaveBeenCalledWith('access', 'MOOV1');
    await store.dispatch(searchMedicines('Te'));
    await store.dispatch(refillMedicine('CARE1'));

    await store.dispatch(verifyOtp('123456'));
    expect(store.getState().care).toEqual(initialCareState);
    await store.dispatch(loadDosage({ memberId: null, date: null }));
    await store.dispatch(signOut());
    expect(store.getState().care.boardStatus).toBe('idle');
  });

  it('keeps the failure when a request or the session is missing', async () => {
    const careApi = idleCareApi({
      dosage: jest.fn(async () => {
        throw new Error('offline');
      }),
      family: jest.fn(async () => {
        throw new Error('offline');
      }),
      medicine: jest.fn(async () => {
        throw new Error('offline');
      }),
      prescriptions: jest.fn(async () => [
        { id: 'closed', source: 'Doctor', issuedOn: '2026-11-30', open: false },
      ]),
      prescription: jest.fn(async () => {
        throw new Error('offline');
      }),
      createMember: jest.fn(async () => {
        throw new Error('offline');
      }),
      createMedicine: jest.fn(async () => {
        throw new Error('offline');
      }),
      schedule: jest.fn(async () => {
        throw new Error('offline');
      }),
      product: jest.fn(async () => {
        throw new Error('offline');
      }),
      search: jest.fn(async () => {
        throw new Error('offline');
      }),
      browse: jest.fn(async () => {
        throw new Error('offline');
      }),
      refill: jest.fn(async () => {
        throw new Error('offline');
      }),
      markDose: jest.fn(async () => {
        throw new Error('offline');
      }),
      completeMedicine: jest.fn(async () => {
        throw new Error('offline');
      }),
    });
    const store = storeFor(careApi);
    await store.dispatch(loadDosage({ memberId: null, date: null }));
    expect(store.getState().care.boardError).toBe('offline');
    await store.dispatch(markDose({ id: 'd', action: 'skipped', memberId: null, date: null }));
    await store.dispatch(completeMedicine({ id: 'med', memberId: null, date: null }));
    expect(store.getState().care.boardError).toBe('offline');
    await store.dispatch(loadFamily());
    expect(store.getState().care.familyError).toBe('offline');
    await store.dispatch(saveMember({ id: null, input: memberInput }));
    await store.dispatch(loadMedicine('med'));
    expect(store.getState().care.medicineError).toBe('offline');
    await store.dispatch(saveMedicine({ id: null, input }));
    await store.dispatch(loadPrescription(undefined));
    expect(store.getState().care.prescription).toBeNull();
    expect(store.getState().care.prescriptionStatus).toBe('ready');
    await store.dispatch(loadPrescription('rx'));
    expect(store.getState().care.prescriptionError).toBe('offline');
    await store.dispatch(confirmSchedule({ id: 'rx', memberId: 'm', lines: [] }));
    await store.dispatch(browseCatalog({ category: 'Pain', page: 1, size: 100 }));
    await store.dispatch(loadProduct('MOOV1'));
    await store.dispatch(searchMedicines('Te'));
    await store.dispatch(refillMedicine('CARE1'));

    store.dispatch(loadDosage.rejected(new Error('x'), 'req', { memberId: null, date: null }));
    expect(store.getState().care.boardError).toBe('Something went wrong');
    store.dispatch(
      markDose.rejected(new Error('x'), 'req', {
        id: 'd',
        action: 'pending',
        memberId: null,
        date: null,
      }),
    );
    store.dispatch(
      completeMedicine.rejected(new Error('x'), 'req', {
        id: 'med',
        memberId: null,
        date: null,
      }),
    );
    expect(store.getState().care.boardError).toBe('Something went wrong');
    store.dispatch(loadFamily.rejected(new Error('x'), 'req', undefined));
    expect(store.getState().care.familyError).toBe('Something went wrong');
    store.dispatch(loadMedicine.rejected(new Error('x'), 'req', 'med'));
    expect(store.getState().care.medicineError).toBe('Something went wrong');
    store.dispatch(loadPrescription.rejected(new Error('x'), 'req', undefined));
    expect(store.getState().care.prescriptionError).toBe('Something went wrong');

    const signedOut = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore()),
      signedOutState(),
    );
    await signedOut.dispatch(loadDosage({ memberId: null, date: null }));
    expect(signedOut.getState().care.boardError).toBe('Sign in is required');
    await signedOut.dispatch(markDose({ id: 'd', action: 'taken', memberId: null, date: null }));
    await signedOut.dispatch(completeMedicine({ id: 'med', memberId: null, date: null }));
    await signedOut.dispatch(loadFamily());
    await signedOut.dispatch(saveMember({ id: 'm', input: memberInput }));
    await signedOut.dispatch(loadMedicine('med'));
    await signedOut.dispatch(saveMedicine({ id: 'med', input }));
    await signedOut.dispatch(loadPrescription('rx'));
    await signedOut.dispatch(confirmSchedule({ id: 'rx', memberId: 'm', lines: [] }));
    await signedOut.dispatch(browseCatalog({ category: 'Pain', page: 1, size: 100 }));
    await signedOut.dispatch(loadProduct('MOOV1'));
    await signedOut.dispatch(searchMedicines('Te'));
    await signedOut.dispatch(refillMedicine('CARE1'));
  });
});
