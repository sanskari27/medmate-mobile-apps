import { requestJson } from '../../../services/api/client';
import { createRequestId } from '../../../services/network/request-id';
import { isRecord } from '../../../utils/record';
import {
  parseCatalogHits,
  parseCatalogPage,
  parseProduct,
  parseDosage,
  parseFamily,
  parseMedicine,
  parseMember,
  parsePrescription,
  parsePrescriptions,
  parseScheduled,
} from '../schemas/care.schema';
import type {
  CatalogHit,
  CatalogPage,
  ProductDetail,
  DosageBoard,
  DoseAction,
  FamilyList,
  FamilyMember,
  Medicine,
  MedicineInput,
  MemberInput,
  Prescription,
  PrescriptionSummary,
  ScheduleLineInput,
} from '../types/care';

export type CareApi = {
  dosage: (token: string, memberId: string | null, date: string | null) => Promise<DosageBoard>;
  markDose: (token: string, id: string, action: DoseAction) => Promise<void>;
  family: (token: string) => Promise<FamilyList>;
  createMember: (token: string, input: MemberInput) => Promise<FamilyMember>;
  updateMember: (token: string, id: string, input: MemberInput) => Promise<FamilyMember>;
  medicine: (token: string, id: string) => Promise<Medicine>;
  createMedicine: (token: string, input: MedicineInput) => Promise<Medicine>;
  updateMedicine: (token: string, id: string, input: MedicineInput) => Promise<Medicine>;
  completeMedicine: (token: string, id: string) => Promise<Medicine>;
  prescriptions: (token: string) => Promise<PrescriptionSummary[]>;
  prescription: (token: string, id: string) => Promise<Prescription>;
  schedule: (
    token: string,
    id: string,
    memberId: string,
    lines: ScheduleLineInput[],
  ) => Promise<number>;
  search: (token: string, query: string) => Promise<CatalogHit[]>;
  browse: (token: string, category: string, page: number, size: number) => Promise<CatalogPage>;
  product: (token: string, productId: string) => Promise<ProductDetail>;
  refill: (token: string, productId: string) => Promise<void>;
};

export function catalogPath(query: string, limit = 20): string {
  const params = new URLSearchParams();
  params.set('q', query);
  params.set('limit', String(limit));
  return `/api/search?${params.toString()}`;
}

export function catalogBrowsePath(category: string, page: number, size: number): string {
  const params = new URLSearchParams();
  params.set('category', category);
  params.set('page', String(page));
  params.set('size', String(size));
  return `/api/search?${params.toString()}`;
}

function catalogPage(payload: unknown): CatalogPage {
  if (isRecord(payload) && 'items' in payload) return parseCatalogPage(payload);
  const items = parseCatalogHits(payload);
  const total =
    isRecord(payload) && typeof payload.total === 'number' && Number.isInteger(payload.total)
      ? payload.total
      : items.length;
  return { items, total };
}

export function dosagePath(memberId: string | null, date: string | null): string {
  const query = new URLSearchParams();
  if (memberId !== null) query.set('memberId', memberId);
  if (date !== null) query.set('date', date);
  const text = query.toString();
  if (text.length === 0) return '/api/v1/customer/dosage';
  return `/api/v1/customer/dosage?${text}`;
}

export function createCareApi(baseUrl: string, fetchImpl?: typeof fetch): CareApi {
  const send = (
    path: string,
    token: string,
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' = 'GET',
    body?: unknown,
  ) => requestJson(baseUrl, { method, path, token, body, requestId: createRequestId() }, fetchImpl);

  return {
    async dosage(token, memberId, date) {
      return parseDosage(await send(dosagePath(memberId, date), token));
    },
    async markDose(token, id, action) {
      await send(`/api/v1/customer/dosage/doses/${id}/${action}`, token, 'POST', {});
    },
    async family(token) {
      return parseFamily(await send('/api/v1/customer/family', token));
    },
    async createMember(token, input) {
      return parseMember(await send('/api/v1/customer/family', token, 'POST', input));
    },
    async updateMember(token, id, input) {
      return parseMember(await send(`/api/v1/customer/family/${id}`, token, 'PATCH', input));
    },
    async medicine(token, id) {
      return parseMedicine(await send(`/api/v1/customer/medicines/${id}`, token));
    },
    async createMedicine(token, input) {
      return parseMedicine(await send('/api/v1/customer/medicines', token, 'POST', input));
    },
    async updateMedicine(token, id, input) {
      return parseMedicine(await send(`/api/v1/customer/medicines/${id}`, token, 'PATCH', input));
    },
    async completeMedicine(token, id) {
      return parseMedicine(
        await send(`/api/v1/customer/medicines/${id}/complete`, token, 'POST', {}),
      );
    },
    async prescriptions(token) {
      return parsePrescriptions(await send('/api/v1/customer/prescriptions', token));
    },
    async prescription(token, id) {
      return parsePrescription(await send(`/api/v1/customer/prescriptions/${id}`, token));
    },
    async schedule(token, id, memberId, lines) {
      return parseScheduled(
        await send(`/api/v1/customer/prescriptions/${id}/schedules`, token, 'POST', {
          memberId,
          lines,
        }),
      );
    },
    async search(token, query) {
      return parseCatalogHits(await send(catalogPath(query), token));
    },
    async browse(token, category, page, size) {
      try {
        return catalogPage(await send(catalogBrowsePath(category, page, size), token));
      } catch {
        return catalogPage(await send(catalogPath(category, Math.min(size, 50)), token));
      }
    },
    async product(token, productId) {
      return parseProduct(await send(`/api/products/${encodeURIComponent(productId)}`, token));
    },
    async refill(token, productId) {
      await send('/api/v1/customer/cart/lines', token, 'PUT', { productId, qty: 1 });
    },
  };
}
