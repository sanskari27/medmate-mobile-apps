import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import {
  parseAppSections,
  parseCoupons,
  parseNearbyPharmacies,
  parseWallet,
} from '../schemas/home.schema';
import { parseCart } from '../schemas/cart.schema';
import { parsePharmacyShelf, parseStoreCoupons } from '../schemas/shelf.schema';
import type { CartSnapshot } from '../types/cart';
import type { AppSection, HomeCoupon, NearbyPharmacy, WalletSnapshot } from '../types/home';
import type { PharmacyShelf, ShelfRequest, StoreCoupon } from '../types/shelf';
import { shelfPath } from '../utils/shelf';

export type HomeApi = {
  listSections: (token: string) => Promise<AppSection[]>;
  listNearby: (token: string, latitude: number, longitude: number) => Promise<NearbyPharmacy[]>;
  listCoupons: (token: string) => Promise<HomeCoupon[]>;
  readWallet: (token: string) => Promise<WalletSnapshot>;
  shelf: (token: string, request: ShelfRequest) => Promise<PharmacyShelf>;
  storeCoupons: (token: string, pharmacyId: string) => Promise<StoreCoupon[]>;
  saveLine: (token: string, productId: string, qty: number) => Promise<void>;
  readCart: (token: string) => Promise<CartSnapshot>;
  applyCoupon: (token: string, code: string) => Promise<CartSnapshot>;
};

export function createHomeApi(baseUrl: string, fetchImpl?: typeof fetch): HomeApi {
  const send = (path: string, token: string, method: 'GET' | 'PUT' = 'GET', body?: unknown) =>
    requestJson(baseUrl, { method, path, token, body, requestId: createRequestId() }, fetchImpl);

  return {
    async listSections(token) {
      return parseAppSections(await send('/api/v1/customer/app-sections', token));
    },
    async listNearby(token, latitude, longitude) {
      const query = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
      });
      return parseNearbyPharmacies(
        await send(`/api/v1/customer/pharmacies/nearby?${query.toString()}`, token),
      );
    },
    async listCoupons(token) {
      return parseCoupons(await send('/api/v1/coupons', token));
    },
    async readWallet(token) {
      return parseWallet(await send('/api/v1/customer/wallet', token));
    },
    async shelf(token, request) {
      return parsePharmacyShelf(await send(shelfPath(request), token));
    },
    async storeCoupons(token, pharmacyId) {
      return parseStoreCoupons(
        await send(`/api/v1/customer/pharmacies/${encodeURIComponent(pharmacyId)}/coupons`, token),
      );
    },
    async saveLine(token, productId, qty) {
      await send('/api/v1/customer/cart/lines', token, 'PUT', { productId, qty });
    },
    async readCart(token) {
      return parseCart(await send('/api/v1/customer/cart', token));
    },
    async applyCoupon(token, code) {
      return parseCart(await send('/api/v1/customer/cart/coupon', token, 'PUT', { code }));
    },
  };
}
