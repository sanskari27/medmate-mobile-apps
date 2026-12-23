import { createAsyncThunk, createSlice, isFulfilled } from '@reduxjs/toolkit';

import { errorDetail } from '../../../services/api/problem';
import { signOut, verifyOtp, type AppExtra } from '../../auth/store/auth.slice';
import type { AddressState } from '../../address/store/address.slice';
import type { CartSnapshot } from '../types/cart';
import type { CartDetail } from '../types/cart-detail';
import type { AppSection, HomeCoupon, NearbyPharmacy, WalletSnapshot } from '../types/home';
import type { PharmacyShelf, ShelfRequest, StoreCoupon } from '../types/shelf';
import { emptyCartDetail } from '../utils/cart-detail';
import { collectOffers, readCoupons } from '../utils/offers';
import type { HomeApi } from '../api/home.api';
import { placeOrder, runCartAction } from './cart.thunks';

export type HomeStatus = 'idle' | 'loading' | 'ready' | 'failed';

export type HomeState = {
  status: HomeStatus;
  sections: AppSection[];
  pharmacies: NearbyPharmacy[];
  coupons: HomeCoupon[];
  storeCoupons: StoreCoupon[];
  balance: number | null;
  cart: CartDetail;
  error: string | null;
};

type ThunkConfig = {
  state: {
    auth: { session: { accessToken: string } | null };
    address: AddressState;
  };
  extra: AppExtra;
  rejectValue: string;
};

export const initialHomeState: HomeState = {
  status: 'idle',
  sections: [],
  pharmacies: [],
  coupons: [],
  storeCoupons: [],
  balance: null,
  cart: emptyCartDetail,
  error: null,
};

export async function loadOfferBanners(homeApi: HomeApi, token: string): Promise<HomeCoupon[]> {
  try {
    return await homeApi.listCoupons(token);
  } catch {
    return [];
  }
}

export async function loadStoreCoupons(
  homeApi: HomeApi,
  token: string,
  pharmacies: NearbyPharmacy[],
): Promise<StoreCoupon[]> {
  try {
    return await collectOffers(pharmacies, (pharmacyId) => homeApi.storeCoupons(token, pharmacyId));
  } catch {
    return [];
  }
}

export const loadWallet = createAsyncThunk<number | null, void, ThunkConfig>(
  'home/wallet',
  async (_argument, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return null;
    try {
      const wallet: WalletSnapshot = await api.extra.homeApi.readWallet(token);
      return wallet.balance;
    } catch {
      return null;
    }
  },
);

export const loadHome = createAsyncThunk<
  {
    sections: AppSection[];
    pharmacies: NearbyPharmacy[];
    coupons: HomeCoupon[];
    storeCoupons: StoreCoupon[];
  },
  void,
  ThunkConfig
>('home/load', async (_argument, api) => {
  const token = api.getState().auth.session?.accessToken;
  if (!token) return api.rejectWithValue('Sign in is required');
  const address = api.getState().address.items.find((item) => item.selected);
  if (!address) return api.rejectWithValue('A delivery address is required');
  try {
    const [sections, pharmacies] = await Promise.all([
      api.extra.homeApi.listSections(token),
      api.extra.homeApi.listNearby(token, address.latitude, address.longitude),
    ]);
    const [coupons, storeCoupons] = await Promise.all([
      loadOfferBanners(api.extra.homeApi, token),
      loadStoreCoupons(api.extra.homeApi, token, pharmacies),
    ]);
    return { sections, pharmacies, coupons, storeCoupons };
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

/** Shops open, close, and pause while the app is in the background. A failure keeps the last list. */
export const refreshNearby = createAsyncThunk<NearbyPharmacy[], void, ThunkConfig>(
  'home/refreshNearby',
  async (_argument, api) => {
    const token = api.getState().auth.session?.accessToken;
    const selected = () => api.getState().address.items.find((item) => item.selected);
    const address = selected();
    if (!token || !address) return api.rejectWithValue('A delivery address is required');
    try {
      const pharmacies = await api.extra.homeApi.listNearby(
        token,
        address.latitude,
        address.longitude,
      );
      if (selected()?.id !== address.id) return api.rejectWithValue('The address changed');
      return pharmacies;
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const readPharmacyShelf = createAsyncThunk<
  { shelf: PharmacyShelf; coupons: StoreCoupon[] },
  ShelfRequest,
  ThunkConfig
>('home/pharmacyShelf', async (request, api) => {
  const token = api.getState().auth.session?.accessToken;
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    const shelf = await api.extra.homeApi.shelf(token, request);
    if (request.category !== null) return { shelf, coupons: [] };
    try {
      const coupons = await api.extra.homeApi.storeCoupons(token, request.pharmacyId);
      return { shelf, coupons };
    } catch {
      return { shelf, coupons: [] };
    }
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const savePharmacyLine = createAsyncThunk<
  CartDetail,
  { productId: string; qty: number },
  ThunkConfig
>('home/savePharmacyLine', async ({ productId, qty }, api) => {
  const token = api.getState().auth.session?.accessToken;
  if (!token) return api.rejectWithValue('Sign in is required');
  try {
    if (qty <= 0) return await api.extra.homeApi.removeLine(token, productId);
    return await api.extra.homeApi.updateLine(token, productId, qty);
  } catch (error) {
    return api.rejectWithValue(errorDetail(error));
  }
});

export const applyPharmacyCoupon = createAsyncThunk<CartSnapshot, string, ThunkConfig>(
  'home/applyPharmacyCoupon',
  async (code, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.homeApi.applyCoupon(token, code);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export type OfferBoard = {
  coupons: StoreCoupon[];
  cart: CartSnapshot;
  addressed: boolean;
};

export const loadCheckoutOffers = createAsyncThunk<StoreCoupon[], string[], ThunkConfig>(
  'home/checkoutOffers',
  async (pharmacyIds, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token || pharmacyIds.length === 0) return [];
    try {
      return await readCoupons(pharmacyIds, (pharmacyId) =>
        api.extra.homeApi.storeCoupons(token, pharmacyId),
      );
    } catch {
      return [];
    }
  },
);

export const loadOffers = createAsyncThunk<OfferBoard, void, ThunkConfig>(
  'home/offers',
  async (_argument, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    const address = api.getState().address.items.find((item) => item.selected);
    try {
      const cart = await api.extra.homeApi.readCart(token);
      if (!address) return { coupons: [], cart, addressed: false };
      const pharmacies = await api.extra.homeApi.listNearby(
        token,
        address.latitude,
        address.longitude,
      );
      const coupons = await collectOffers(pharmacies, (pharmacyId) =>
        api.extra.homeApi.storeCoupons(token, pharmacyId),
      );
      return { coupons, cart, addressed: true };
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

const homeSlice = createSlice({
  name: 'home',
  initialState: initialHomeState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(loadHome.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadHome.fulfilled, (state, action) => {
        state.status = 'ready';
        state.sections = action.payload.sections;
        state.pharmacies = action.payload.pharmacies;
        state.coupons = action.payload.coupons;
        state.storeCoupons = action.payload.storeCoupons;
        state.error = null;
      })
      .addCase(refreshNearby.fulfilled, (state, action) => {
        state.pharmacies = action.payload;
      })
      .addCase(loadWallet.fulfilled, (state, action) => {
        state.balance = action.payload;
      })
      .addCase(loadHome.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Something went wrong';
      })
      .addCase(placeOrder.fulfilled, (state) => {
        // The server empties the cart at checkout, also before an online payment.
        state.cart = emptyCartDetail;
      })
      .addCase(verifyOtp.fulfilled, () => initialHomeState)
      .addCase(signOut.fulfilled, () => initialHomeState)
      .addMatcher(isFulfilled(runCartAction, savePharmacyLine), (state, action) => {
        state.cart = action.payload;
      });
  },
});

export const homeReducer = homeSlice.reducer;
