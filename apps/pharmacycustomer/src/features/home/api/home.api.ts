import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import {
  parseAppSections,
  parseCoupons,
  parseNearbyPharmacies,
  parseWallet,
} from '../schemas/home.schema';
import { parseCart } from '../schemas/cart.schema';
import { parseCartDetail } from '../schemas/cart-detail.schema';
import {
  parseCustomerOrder,
  parseOrderList,
  parsePlacedOrder,
} from '../schemas/order-detail.schema';
import type { CartDetail, DeliveryKind, PaymentType, PlacedOrder } from '../types/cart-detail';
import type { CustomerOrder, CustomerOrderList } from '../types/order-detail';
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
  readCartDetail: (token: string) => Promise<CartDetail>;
  updateLine: (token: string, productId: string, qty: number) => Promise<CartDetail>;
  removeLine: (token: string, productId: string) => Promise<CartDetail>;
  choosePharmacies: (token: string, pharmacyIds: string[]) => Promise<CartDetail>;
  setDeliveryType: (token: string, type: DeliveryKind) => Promise<CartDetail>;
  setPaymentMethod: (token: string, type: PaymentType) => Promise<CartDetail>;
  applyCartCoupon: (token: string, code: string) => Promise<CartDetail>;
  clearCoupon: (token: string) => Promise<CartDetail>;
  attachPrescription: (token: string, prescriptionUploadId: string) => Promise<CartDetail>;
  checkout: (token: string) => Promise<PlacedOrder>;
  listOrders: (token: string) => Promise<CustomerOrderList>;
  getOrder: (token: string, orderId: string) => Promise<CustomerOrder>;
  confirmPayment: (token: string, orderId: string) => Promise<CustomerOrder>;
  reopenPayment: (token: string, orderId: string) => Promise<CustomerOrder>;
};

type Method = 'GET' | 'PUT' | 'POST' | 'DELETE';

export function createHomeApi(baseUrl: string, fetchImpl?: typeof fetch): HomeApi {
  const send = (path: string, token: string, method: Method = 'GET', body?: unknown) =>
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
    async readCartDetail(token) {
      return parseCartDetail(await send('/api/v1/customer/cart', token));
    },
    async updateLine(token, productId, qty) {
      return parseCartDetail(
        await send('/api/v1/customer/cart/lines', token, 'PUT', { productId, qty }),
      );
    },
    async removeLine(token, productId) {
      return parseCartDetail(
        await send(`/api/v1/customer/cart/lines/${encodeURIComponent(productId)}`, token, 'DELETE'),
      );
    },
    async choosePharmacies(token, pharmacyIds) {
      return parseCartDetail(
        await send('/api/v1/customer/cart/pharmacies', token, 'PUT', { pharmacyIds }),
      );
    },
    async setDeliveryType(token, type) {
      return parseCartDetail(
        await send('/api/v1/customer/cart/delivery-type', token, 'PUT', { type }),
      );
    },
    async setPaymentMethod(token, type) {
      return parseCartDetail(
        await send('/api/v1/customer/cart/payment-method', token, 'PUT', { type }),
      );
    },
    async applyCartCoupon(token, code) {
      return parseCartDetail(await send('/api/v1/customer/cart/coupon', token, 'PUT', { code }));
    },
    async clearCoupon(token) {
      return parseCartDetail(await send('/api/v1/customer/cart/coupon', token, 'DELETE'));
    },
    async attachPrescription(token, prescriptionUploadId) {
      return parseCartDetail(
        await send('/api/v1/customer/cart/prescription', token, 'PUT', { prescriptionUploadId }),
      );
    },
    async checkout(token) {
      return parsePlacedOrder(await send('/api/v1/customer/cart/checkout', token, 'POST', {}));
    },
    async listOrders(token) {
      return parseOrderList(await send('/api/v1/customer/orders', token));
    },
    async getOrder(token, orderId) {
      return parseCustomerOrder(
        await send(`/api/v1/customer/orders/${encodeURIComponent(orderId)}`, token),
      );
    },
    async confirmPayment(token, orderId) {
      return parseCustomerOrder(
        await send(
          `/api/v1/customer/orders/${encodeURIComponent(orderId)}/payment/confirm`,
          token,
          'POST',
          {},
        ),
      );
    },
    async reopenPayment(token, orderId) {
      return parseCustomerOrder(
        await send(
          `/api/v1/customer/orders/${encodeURIComponent(orderId)}/payment`,
          token,
          'POST',
          {},
        ),
      );
    },
  };
}
