import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { errorDetail } from '../../../services/api/problem';
import { signOut, verifyOtp, type AppExtra } from '../../auth/store/auth.slice';
import type {
  DosageBoard,
  DoseAction,
  FamilyMember,
  Medicine,
  MedicineInput,
  MemberInput,
  Prescription,
  ScheduleLineInput,
  CatalogHit,
  CatalogPage,
  ProductDetail,
} from '../types/care';
import { syncDoseReminders } from './sync-dose-reminders';

export { clearDoseReminders, syncDoseReminders } from './sync-dose-reminders';

export type CareStatus = 'idle' | 'loading' | 'ready' | 'failed';

export type CareState = {
  boardStatus: CareStatus;
  board: DosageBoard | null;
  boardError: string | null;
  familyStatus: CareStatus;
  family: FamilyMember[];
  familyToday: string;
  familyError: string | null;
  medicineStatus: CareStatus;
  medicine: Medicine | null;
  medicineError: string | null;
  prescriptionStatus: CareStatus;
  prescription: Prescription | null;
  prescriptionError: string | null;
};

type ThunkConfig = {
  state: { auth: { session: { accessToken: string } | null } };
  extra: AppExtra;
  rejectValue: string;
};

export const initialCareState: CareState = {
  boardStatus: 'idle',
  board: null,
  boardError: null,
  familyStatus: 'idle',
  family: [],
  familyToday: '',
  familyError: null,
  medicineStatus: 'idle',
  medicine: null,
  medicineError: null,
  prescriptionStatus: 'idle',
  prescription: null,
  prescriptionError: null,
};

function tokenOf(api: {
  getState(): ThunkConfig['state'];
  rejectWithValue(value: string): unknown;
}): string | null {
  return api.getState().auth.session?.accessToken ?? null;
}

export const loadDosage = createAsyncThunk<
  DosageBoard,
  { memberId: string | null; date: string | null },
  ThunkConfig
>('care/loadDosage', async (query, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    return await api.extra.careApi.dosage(token, query.memberId, query.date);
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const markDose = createAsyncThunk<
  DosageBoard,
  { id: string; action: DoseAction; memberId: string | null; date: string | null },
  ThunkConfig
>('care/markDose', async (query, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    await api.extra.careApi.markDose(token, query.id, query.action);
    return await api.extra.careApi.dosage(token, query.memberId, query.date);
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const loadFamily = createAsyncThunk<
  { today: string; members: FamilyMember[] },
  void,
  ThunkConfig
>('care/loadFamily', async (_argument, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    return await api.extra.careApi.family(token);
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const saveMember = createAsyncThunk<
  FamilyMember,
  { id: string | null; input: MemberInput },
  ThunkConfig
>('care/saveMember', async (query, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    if (query.id === null) return await api.extra.careApi.createMember(token, query.input);
    return await api.extra.careApi.updateMember(token, query.id, query.input);
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const loadMedicine = createAsyncThunk<Medicine, string, ThunkConfig>(
  'care/loadMedicine',
  async (id, api) => {
    const token = tokenOf(api);
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.careApi.medicine(token, id);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const saveMedicine = createAsyncThunk<
  Medicine,
  { id: string | null; input: MedicineInput },
  ThunkConfig
>('care/saveMedicine', async (query, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    const medicine =
      query.id === null
        ? await api.extra.careApi.createMedicine(token, query.input)
        : await api.extra.careApi.updateMedicine(token, query.id, query.input);
    void api.dispatch(syncDoseReminders());
    return medicine;
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const completeMedicine = createAsyncThunk<
  DosageBoard,
  { id: string; memberId: string | null; date: string | null },
  ThunkConfig
>('care/completeMedicine', async (query, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    await api.extra.careApi.completeMedicine(token, query.id);
    const board = await api.extra.careApi.dosage(token, query.memberId, query.date);
    void api.dispatch(syncDoseReminders());
    return board;
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const loadPrescription = createAsyncThunk<
  Prescription | null,
  string | undefined,
  ThunkConfig
>('care/loadPrescription', async (id, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    const prescriptionId =
      id ?? (await api.extra.careApi.prescriptions(token)).find((item) => item.open)?.id;
    if (prescriptionId === undefined) return null;
    return await api.extra.careApi.prescription(token, prescriptionId);
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const confirmSchedule = createAsyncThunk<
  number,
  { id: string; memberId: string; lines: ScheduleLineInput[] },
  ThunkConfig
>('care/confirmSchedule', async (query, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    const scheduled = await api.extra.careApi.schedule(
      token,
      query.id,
      query.memberId,
      query.lines,
    );
    void api.dispatch(syncDoseReminders());
    return scheduled;
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const browseCatalog = createAsyncThunk<
  CatalogPage,
  { category: string; page: number; size: number },
  ThunkConfig
>('care/browseCatalog', async (query, api) => {
  const token = tokenOf(api);
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    return await api.extra.careApi.browse(token, query.category, query.page, query.size);
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const loadProduct = createAsyncThunk<ProductDetail, string, ThunkConfig>(
  'care/loadProduct',
  async (productId, api) => {
    const token = tokenOf(api);
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.careApi.product(token, productId);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const searchMedicines = createAsyncThunk<CatalogHit[], string, ThunkConfig>(
  'care/searchMedicines',
  async (query, api) => {
    const token = tokenOf(api);
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.careApi.search(token, query);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const refillMedicine = createAsyncThunk<void, string, ThunkConfig>(
  'care/refillMedicine',
  async (productId, api) => {
    const token = tokenOf(api);
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      await api.extra.careApi.refill(token, productId);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

const careSlice = createSlice({
  name: 'care',
  initialState: initialCareState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(loadDosage.pending, (state) => {
        state.boardStatus = 'loading';
        state.boardError = null;
      })
      .addCase(loadDosage.fulfilled, (state, action) => {
        state.boardStatus = 'ready';
        state.board = action.payload;
        state.boardError = null;
      })
      .addCase(loadDosage.rejected, (state, action) => {
        state.boardStatus = 'failed';
        state.boardError = action.payload ?? 'Something went wrong';
      })
      .addCase(markDose.pending, (state) => {
        state.boardStatus = 'loading';
        state.boardError = null;
      })
      .addCase(markDose.fulfilled, (state, action) => {
        state.boardStatus = 'ready';
        state.board = action.payload;
        state.boardError = null;
      })
      .addCase(markDose.rejected, (state, action) => {
        state.boardStatus = 'failed';
        state.boardError = action.payload ?? 'Something went wrong';
      })
      .addCase(completeMedicine.pending, (state) => {
        state.boardStatus = 'loading';
        state.boardError = null;
      })
      .addCase(completeMedicine.fulfilled, (state, action) => {
        state.boardStatus = 'ready';
        state.board = action.payload;
        state.boardError = null;
      })
      .addCase(completeMedicine.rejected, (state, action) => {
        state.boardStatus = 'failed';
        state.boardError = action.payload ?? 'Something went wrong';
      })
      .addCase(loadFamily.pending, (state) => {
        state.familyStatus = 'loading';
        state.familyError = null;
      })
      .addCase(loadFamily.fulfilled, (state, action) => {
        state.familyStatus = 'ready';
        state.family = action.payload.members;
        state.familyToday = action.payload.today;
        state.familyError = null;
      })
      .addCase(loadFamily.rejected, (state, action) => {
        state.familyStatus = 'failed';
        state.familyError = action.payload ?? 'Something went wrong';
      })
      .addCase(loadMedicine.pending, (state) => {
        state.medicineStatus = 'loading';
        state.medicineError = null;
      })
      .addCase(loadMedicine.fulfilled, (state, action) => {
        state.medicineStatus = 'ready';
        state.medicine = action.payload;
        state.medicineError = null;
      })
      .addCase(loadMedicine.rejected, (state, action) => {
        state.medicineStatus = 'failed';
        state.medicineError = action.payload ?? 'Something went wrong';
      })
      .addCase(loadPrescription.pending, (state) => {
        state.prescriptionStatus = 'loading';
        state.prescriptionError = null;
      })
      .addCase(loadPrescription.fulfilled, (state, action) => {
        state.prescriptionStatus = 'ready';
        state.prescription = action.payload;
        state.prescriptionError = null;
      })
      .addCase(loadPrescription.rejected, (state, action) => {
        state.prescriptionStatus = 'failed';
        state.prescriptionError = action.payload ?? 'Something went wrong';
      })
      .addCase(verifyOtp.fulfilled, () => initialCareState)
      .addCase(signOut.fulfilled, () => initialCareState);
  },
});

export const careReducer = careSlice.reducer;
