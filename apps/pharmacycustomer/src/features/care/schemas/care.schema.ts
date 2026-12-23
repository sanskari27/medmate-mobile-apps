import { isRecord } from '../../../utils/record';
import type {
  CatalogHit,
  CatalogPage,
  ProductDetail,
  ProductOffer,
  ProductQuestion,
  ProductSafety,
  DosageBoard,
  Dose,
  DoseGroup,
  DoseSlot,
  DoseStatus,
  DoseUnit,
  FamilyList,
  FamilyMember,
  FoodTiming,
  Medicine,
  MedicineLine,
  Person,
  Prescription,
  PrescriptionLine,
  PrescriptionSummary,
  Relation,
  WeekDay,
} from '../types/care';

const rejected = 'Care could not be read';

const relations = new Set<Relation>([
  'self',
  'mother',
  'father',
  'spouse',
  'son',
  'daughter',
  'brother',
  'sister',
  'grandmother',
  'grandfather',
  'other',
]);
const slots = new Set<DoseSlot>(['morning', 'afternoon', 'evening', 'night']);
const statuses = new Set<DoseStatus>(['pending', 'taken', 'skipped']);
const units = new Set<DoseUnit>(['tablet', 'capsule', 'ml']);
const foods = new Set<FoodTiming>(['before', 'after', 'any']);

export function parseDosage(payload: unknown): DosageBoard {
  if (!isRecord(payload)) throw new Error(rejected);
  return {
    date: readString(payload, 'date'),
    today: readString(payload, 'today'),
    memberId: readNullableString(payload, 'memberId'),
    people: readArray(payload, 'people').map(readPerson),
    progress: readProgress(payload.progress),
    week: readArray(payload, 'week').map(readDay),
    lowStock: payload.lowStock === null ? null : readLowStock(payload.lowStock),
    groups: readArray(payload, 'groups').map(readGroup),
    medicines: readArray(payload, 'medicines').map(readMedicineLine),
    prescriptionId: readNullableString(payload, 'prescriptionId'),
  };
}

export function parseFamily(payload: unknown): FamilyList {
  if (!isRecord(payload)) throw new Error(rejected);
  return {
    today: readString(payload, 'today'),
    members: readArray(payload, 'members').map(readMember),
  };
}

export function parseMember(payload: unknown): FamilyMember {
  if (!isRecord(payload) || !isRecord(payload.member)) throw new Error(rejected);
  return readMember(payload.member);
}

export function parseMedicine(payload: unknown): Medicine {
  if (!isRecord(payload) || !isRecord(payload.medicine)) throw new Error(rejected);
  return readMedicine(payload.medicine);
}

export function parsePrescriptions(payload: unknown): PrescriptionSummary[] {
  if (!isRecord(payload)) throw new Error(rejected);
  return readArray(payload, 'prescriptions').map(readSummary);
}

export function parsePrescription(payload: unknown): Prescription {
  if (!isRecord(payload) || !isRecord(payload.prescription)) throw new Error(rejected);
  const prescription = payload.prescription;
  return {
    id: readString(prescription, 'id'),
    source: readString(prescription, 'source'),
    issuedOn: readString(prescription, 'issuedOn'),
    lines: readArray(prescription, 'lines').map(readLine),
  };
}

export function parseScheduled(payload: unknown): number {
  if (!isRecord(payload)) throw new Error(rejected);
  return readInteger(payload, 'scheduled');
}

export function parseCatalogHits(payload: unknown): CatalogHit[] {
  if (!isRecord(payload)) throw new Error(rejected);
  if ('drug' in payload || 'fmcg' in payload) {
    return [
      ...readOptionalArray(payload, 'drug').map((row) => readCatalogHit(row, true)),
      ...readOptionalArray(payload, 'fmcg').map((row) => readCatalogHit(row, false)),
    ];
  }
  return readArray(payload, 'items').map(readHit);
}

export function parseCatalogPage(payload: unknown): CatalogPage {
  if (!isRecord(payload)) throw new Error(rejected);
  return {
    items: readArray(payload, 'items').map(readHit),
    total: readInteger(payload, 'total'),
  };
}

export function parseProduct(payload: unknown): ProductDetail {
  if (!isRecord(payload)) throw new Error(rejected);
  if ('drug' in payload || 'fmcg' in payload) {
    const drug = readOptionalArray(payload, 'drug')[0];
    if (drug !== undefined) return readDrugProduct(drug);
    const goods = readOptionalArray(payload, 'fmcg')[0];
    if (goods !== undefined) return readFmcgProduct(goods);
    throw new Error(rejected);
  }
  const displayName = readNullableString(payload, 'displayName');
  const name =
    displayName !== null && displayName.length > 0 ? displayName : readString(payload, 'name');
  return {
    productId: readString(payload, 'productId'),
    name,
    marketerName: readOptionalText(payload, 'marketerName'),
    pack: readOptionalText(payload, 'pack'),
    productForm: readOptionalText(payload, 'productForm'),
    composition: readOptionalText(payload, 'composition'),
    rxRequired: readBoolean(payload, 'rxRequired'),
    categories: readStrings(payload, 'categories'),
    images: readStrings(payload, 'images'),
    introduction: readOptionalText(payload, 'introduction'),
    benefits: readOptionalText(payload, 'benefits'),
    howToUse: readOptionalText(payload, 'howToUse'),
    ifMiss: readOptionalText(payload, 'ifMiss'),
    storage: readOptionalText(payload, 'storage'),
    mrp: readOptionalText(payload, 'mrp'),
    uses: readStrings(payload, 'uses'),
    sideEffects: readStrings(payload, 'sideEffects'),
    safety: readArray(payload, 'safety').map(readSafety),
    questions: readArray(payload, 'questions').map(readQuestion),
    offers: readArray(payload, 'offers').map(readOffer),
    similar: readArray(payload, 'similar').map(readHit),
  };
}

function readOptionalArray(record: Record<string, unknown>, key: string): unknown[] {
  if (!(key in record) || record[key] === null) return [];
  return readArray(record, key);
}

function readPack(record: Record<string, unknown>): string | null {
  if ('package' in record) return readOptionalText(record, 'package');
  return readOptionalText(record, 'pack');
}

function listedName(record: Record<string, unknown>): string {
  const displayName = readOptionalText(record, 'displayName');
  if (displayName !== null) return displayName;
  if ('productName' in record) return readString(record, 'productName');
  return readString(record, 'name');
}

function listedPrice(mrp: string | null): number {
  if (mrp === null) return 0;
  const amount = Number(mrp);
  return Number.isFinite(amount) ? amount : 0;
}

function readCatalogHit(value: unknown, drug: boolean): CatalogHit {
  if (!isRecord(value)) throw new Error(rejected);
  const mrp = readOptionalText(value, 'mrp');
  return {
    productId: readString(value, 'productId'),
    name: listedName(value),
    price: listedPrice(mrp),
    image: readOptionalText(value, 'image'),
    rxRequired: drug ? readBoolean(value, 'prescriptionRequired') : false,
    marketerName: readOptionalText(value, 'marketerName'),
    pack: readPack(value),
    productForm: readOptionalText(value, 'productForm'),
    composition: null,
    onlineMrp: mrp,
    onlinePrice: null,
  };
}

function readDrugProduct(value: unknown): ProductDetail {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    productId: readString(value, 'productId'),
    name: listedName(value),
    marketerName: readOptionalText(value, 'marketerName'),
    pack: readPack(value),
    productForm: readOptionalText(value, 'productForm'),
    composition: null,
    rxRequired: readBoolean(value, 'prescriptionRequired'),
    categories: 'categories' in value ? readStrings(value, 'categories') : [],
    images: 'images' in value ? readStrings(value, 'images') : [],
    introduction: readOptionalText(value, 'introduction'),
    benefits: readOptionalText(value, 'benefits'),
    howToUse: readOptionalText(value, 'howToUse'),
    ifMiss: readOptionalText(value, 'ifMiss'),
    storage: readOptionalText(value, 'storage'),
    mrp: readOptionalText(value, 'mrp'),
    uses: 'uses' in value ? readStrings(value, 'uses') : [],
    sideEffects: 'sideEffects' in value ? readStrings(value, 'sideEffects') : [],
    safety: 'safety' in value ? readArray(value, 'safety').map(readSafety) : [],
    questions: 'questions' in value ? readArray(value, 'questions').map(readQuestion) : [],
    offers: [],
    similar: [],
  };
}

function readFmcgProduct(value: unknown): ProductDetail {
  if (!isRecord(value)) throw new Error(rejected);
  const benefits = 'benefits' in value ? readStrings(value, 'benefits') : [];
  const safety = 'safety' in value ? readStrings(value, 'safety') : [];
  return {
    productId: readString(value, 'productId'),
    name: listedName(value),
    marketerName: readOptionalText(value, 'marketerName'),
    pack: readPack(value),
    productForm: readOptionalText(value, 'productForm'),
    composition: null,
    rxRequired: false,
    categories: 'categories' in value ? readStrings(value, 'categories') : [],
    images: 'images' in value ? readStrings(value, 'images') : [],
    introduction: readOptionalText(value, 'information'),
    benefits: benefits.length === 0 ? null : benefits.join('\n'),
    howToUse: readOptionalText(value, 'directionsForUse'),
    ifMiss: null,
    storage: null,
    mrp: readOptionalText(value, 'mrp'),
    uses: [],
    sideEffects: [],
    safety: safety.map((detail) => ({ topic: null, level: null, detail })),
    questions: [],
    offers: [],
    similar: [],
  };
}

function readSafety(value: unknown): ProductSafety {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    topic: readNullableString(value, 'topic'),
    level: readNullableString(value, 'level'),
    detail: readString(value, 'detail'),
  };
}

function readQuestion(value: unknown): ProductQuestion {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    question: readString(value, 'question'),
    answer: readString(value, 'answer'),
  };
}

function readOffer(value: unknown): ProductOffer {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    pharmacyId: readString(value, 'pharmacyId'),
    pharmacyName: readString(value, 'pharmacyName'),
    distanceKm: readNumber(value, 'distanceKm'),
    onlineMrp: readString(value, 'onlineMrp'),
    onlinePrice: readString(value, 'onlinePrice'),
    deliveryCharge: readDelivery(value.deliveryCharge),
    licenceNumber: readNullableString(value, 'licenceNumber'),
    pharmacistName: readNullableString(value, 'pharmacistName'),
    city: readNullableString(value, 'city'),
    closesOn: readNullableString(value, 'closesOn'),
    closed: readBoolean(value, 'closed'),
  };
}

function readDelivery(value: unknown): ProductOffer['deliveryCharge'] {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    amount: readString(value, 'amount'),
    distanceKm: readNumber(value, 'distanceKm'),
  };
}

function readPerson(value: unknown): Person {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    name: readString(value, 'name'),
    relation: readRelation(value.relation),
  };
}

function readProgress(value: unknown): DosageBoard['progress'] {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    taken: readInteger(value, 'taken'),
    total: readInteger(value, 'total'),
    percent: readInteger(value, 'percent'),
    next: readNullableString(value, 'next'),
  };
}

function readDay(value: unknown): WeekDay {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    date: readString(value, 'date'),
    weekday: readString(value, 'weekday'),
    day: readInteger(value, 'day'),
    complete: readBoolean(value, 'complete'),
    today: readBoolean(value, 'today'),
    selected: readBoolean(value, 'selected'),
    percent: readInteger(value, 'percent'),
    total: readInteger(value, 'total'),
  };
}

function readLowStock(value: unknown): DosageBoard['lowStock'] {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    medicineId: readString(value, 'medicineId'),
    productId: readNullableString(value, 'productId'),
    title: readString(value, 'title'),
    detail: readString(value, 'detail'),
  };
}

function readGroup(value: unknown): DoseGroup {
  if (!isRecord(value)) throw new Error(rejected);
  const slot = value.slot;
  if (!isSlot(slot)) throw new Error(rejected);
  return {
    slot,
    taken: readInteger(value, 'taken'),
    total: readInteger(value, 'total'),
    doses: readArray(value, 'doses').map(readDose),
  };
}

function readDose(value: unknown): Dose {
  if (!isRecord(value)) throw new Error(rejected);
  const status = value.status;
  if (!isStatus(status)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    medicineId: readString(value, 'medicineId'),
    name: readString(value, 'name'),
    detail: readString(value, 'detail'),
    time: readString(value, 'time'),
    timeLabel: readString(value, 'timeLabel'),
    status,
    due: readBoolean(value, 'due'),
  };
}

function readMedicineLine(value: unknown): MedicineLine {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    name: readString(value, 'name'),
    summary: readString(value, 'summary'),
    stockLine: readString(value, 'stockLine'),
    productId: readNullableString(value, 'productId'),
  };
}

function readMember(value: unknown): FamilyMember {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    displayName: readString(value, 'displayName'),
    relation: readRelation(value.relation),
    ageYears: readNullableInteger(value, 'ageYears'),
    birthday: readNullableString(value, 'birthday'),
    conditions: readStrings(value, 'conditions'),
    allergies: readStrings(value, 'allergies'),
    mobile: readNullableString(value, 'mobile'),
    consent: readBoolean(value, 'consent'),
    medicineCount: readInteger(value, 'medicineCount'),
    dosesTakenToday: readInteger(value, 'dosesTakenToday'),
    dosesToday: readInteger(value, 'dosesToday'),
  };
}

function readMedicine(value: Record<string, unknown>): Medicine {
  const doseUnit = value.doseUnit;
  const food = value.food;
  if (!isUnit(doseUnit) || !isFood(food)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    memberId: readString(value, 'memberId'),
    productId: readNullableString(value, 'productId'),
    name: readString(value, 'name'),
    doseAmount: readNumber(value, 'doseAmount'),
    doseUnit,
    food,
    weekdays: readString(value, 'weekdays'),
    startsOn: readString(value, 'startsOn'),
    endsOn: readNullableString(value, 'endsOn'),
    stockUnits: readNumber(value, 'stockUnits'),
    unitsPerDose: readNumber(value, 'unitsPerDose'),
    reminders: readBoolean(value, 'reminders'),
    note: readNullableString(value, 'note'),
    times: readStrings(value, 'times'),
    supplyDays: readInteger(value, 'supplyDays'),
  };
}

function readSummary(value: unknown): PrescriptionSummary {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    source: readString(value, 'source'),
    issuedOn: readString(value, 'issuedOn'),
    open: readBoolean(value, 'open'),
  };
}

function readLine(value: unknown): PrescriptionLine {
  if (!isRecord(value)) throw new Error(rejected);
  return {
    id: readString(value, 'id'),
    productId: readNullableString(value, 'productId'),
    name: readString(value, 'name'),
    doseLabel: readString(value, 'doseLabel'),
    scheduled: readBoolean(value, 'scheduled'),
    rx: readBoolean(value, 'rx'),
  };
}

function readHit(value: unknown): CatalogHit {
  if (!isRecord(value)) throw new Error(rejected);
  const displayName = readNullableString(value, 'displayName');
  const name =
    displayName !== null && displayName.length > 0 ? displayName : readString(value, 'name');
  const image = readNullableString(value, 'image');
  return {
    productId: readString(value, 'productId'),
    name,
    price: readNumber(value, 'price'),
    image: image !== null && image.length > 0 ? image : null,
    rxRequired: readBoolean(value, 'rxRequired'),
    marketerName: readOptionalText(value, 'marketerName'),
    pack: readOptionalText(value, 'pack'),
    productForm: readOptionalText(value, 'productForm'),
    composition: readOptionalText(value, 'composition'),
    onlineMrp: readNullableString(value, 'onlineMrp'),
    onlinePrice: readNullableString(value, 'onlinePrice'),
  };
}

function readRelation(value: unknown): Relation {
  if (typeof value !== 'string' || !relations.has(value as Relation)) throw new Error(rejected);
  return value as Relation;
}

function isSlot(value: unknown): value is DoseSlot {
  return typeof value === 'string' && slots.has(value as DoseSlot);
}

function isStatus(value: unknown): value is DoseStatus {
  return typeof value === 'string' && statuses.has(value as DoseStatus);
}

function isUnit(value: unknown): value is DoseUnit {
  return typeof value === 'string' && units.has(value as DoseUnit);
}

function isFood(value: unknown): value is FoodTiming {
  return typeof value === 'string' && foods.has(value as FoodTiming);
}

function readArray(record: Record<string, unknown>, key: string): unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) throw new Error(rejected);
  return value;
}

function readStrings(record: Record<string, unknown>, key: string): string[] {
  return readArray(record, key).map((item) => {
    if (typeof item !== 'string') throw new Error(rejected);
    return item;
  });
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) throw new Error(rejected);
  return value;
}

function readNullableString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== 'string') throw new Error(rejected);
  return value;
}

function readOptionalText(record: Record<string, unknown>, key: string): string | null {
  if (!(key in record) || record[key] === null) return null;
  const value = record[key];
  if (typeof value !== 'string') throw new Error(rejected);
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function readInteger(record: Record<string, unknown>, key: string): number {
  const value = readNumber(record, key);
  if (!Number.isInteger(value)) throw new Error(rejected);
  return value;
}

function readNullableInteger(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error(rejected);
  return value;
}

function readNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || Number.isNaN(value)) throw new Error(rejected);
  return value;
}

function readBoolean(record: Record<string, unknown>, key: string): boolean {
  const value = record[key];
  if (typeof value !== 'boolean') throw new Error(rejected);
  return value;
}
