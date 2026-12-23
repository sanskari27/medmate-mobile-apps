import { createAsyncThunk } from '@reduxjs/toolkit';

import { errorDetail } from '../../../services/api/problem';
import type { AppExtra } from '../../auth/store/auth.slice';
import type { CartDetail, DeliveryKind, PaymentType, PlacedOrder } from '../types/cart-detail';
import type { CustomerOrder, CustomerOrderList } from '../types/order-detail';

type ThunkConfig = {
  state: { auth: { session: { accessToken: string } | null } };
  extra: AppExtra;
  rejectValue: string;
};

export type CartAction =
  | { kind: 'load' }
  | { kind: 'qty'; productId: string; qty: number }
  | { kind: 'remove'; productId: string }
  | { kind: 'pharmacies'; pharmacyIds: string[] }
  | { kind: 'delivery'; type: DeliveryKind }
  | { kind: 'payment'; type: PaymentType }
  | { kind: 'coupon'; code: string }
  | { kind: 'clearCoupon' }
  | { kind: 'prescription'; uploadId: string };

export const runCartAction = createAsyncThunk<CartDetail, CartAction, ThunkConfig>(
  'home/cartAction',
  async (action, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    const home = api.extra.homeApi;
    try {
      switch (action.kind) {
        case 'load':
          return await home.readCartDetail(token);
        case 'qty':
          return await home.updateLine(token, action.productId, action.qty);
        case 'remove':
          return await home.removeLine(token, action.productId);
        case 'pharmacies':
          return await home.choosePharmacies(token, action.pharmacyIds);
        case 'delivery':
          return await home.setDeliveryType(token, action.type);
        case 'payment':
          return await home.setPaymentMethod(token, action.type);
        case 'coupon':
          return await home.applyCartCoupon(token, action.code);
        case 'clearCoupon':
          return await home.clearCoupon(token);
        case 'prescription':
          return await home.attachPrescription(token, action.uploadId);
      }
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const placeOrder = createAsyncThunk<PlacedOrder, string, ThunkConfig>(
  'home/placeOrder',
  async (expectedPayable, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.homeApi.checkout(token, expectedPayable);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const loadOrder = createAsyncThunk<CustomerOrder, string, ThunkConfig>(
  'home/loadOrder',
  async (orderId, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.homeApi.getOrder(token, orderId);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const cancelOrder = createAsyncThunk<CustomerOrder, string, ThunkConfig>(
  'home/cancelOrder',
  async (orderId, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.homeApi.cancelOrder(token, orderId);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const confirmPayment = createAsyncThunk<CustomerOrder, string, ThunkConfig>(
  'home/confirmPayment',
  async (orderId, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.homeApi.confirmPayment(token, orderId);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const reopenPayment = createAsyncThunk<CustomerOrder, string, ThunkConfig>(
  'home/reopenPayment',
  async (orderId, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.homeApi.reopenPayment(token, orderId);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);

export const listOrders = createAsyncThunk<CustomerOrderList, void, ThunkConfig>(
  'home/listOrders',
  async (_argument, api) => {
    const token = api.getState().auth.session?.accessToken;
    if (!token) return api.rejectWithValue('Sign in is required');
    try {
      return await api.extra.homeApi.listOrders(token);
    } catch (error) {
      return api.rejectWithValue(errorDetail(error));
    }
  },
);
