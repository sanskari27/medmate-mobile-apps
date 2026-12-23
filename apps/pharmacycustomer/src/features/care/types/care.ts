export type DoseStatus = 'pending' | 'taken' | 'skipped';
export type DoseSlot = 'morning' | 'afternoon' | 'evening' | 'night';
export type DoseUnit = 'tablet' | 'capsule' | 'ml';
export type FoodTiming = 'before' | 'after' | 'any';
export type Relation =
  | 'self'
  | 'mother'
  | 'father'
  | 'spouse'
  | 'son'
  | 'daughter'
  | 'brother'
  | 'sister'
  | 'grandmother'
  | 'grandfather'
  | 'other';

export type Person = {
  id: string;
  name: string;
  relation: Relation;
};

export type Dose = {
  id: string;
  medicineId: string;
  name: string;
  detail: string;
  time: string;
  timeLabel: string;
  status: DoseStatus;
  due: boolean;
};

export type DoseGroup = {
  slot: DoseSlot;
  taken: number;
  total: number;
  doses: Dose[];
};

export type WeekDay = {
  date: string;
  weekday: string;
  day: number;
  complete: boolean;
  today: boolean;
  selected: boolean;
  percent: number;
  /** Doses scheduled that day. */
  total: number;
};

export type LowStock = {
  medicineId: string;
  productId: string | null;
  title: string;
  detail: string;
};

export type MedicineLine = {
  id: string;
  name: string;
  summary: string;
  stockLine: string;
  productId: string | null;
};

export type DosageProgress = {
  taken: number;
  total: number;
  percent: number;
  next: string | null;
};

export type DosageBoard = {
  date: string;
  today: string;
  memberId: string | null;
  people: Person[];
  progress: DosageProgress;
  week: WeekDay[];
  lowStock: LowStock | null;
  groups: DoseGroup[];
  medicines: MedicineLine[];
  prescriptionId: string | null;
};

export type FamilyMember = {
  id: string;
  displayName: string;
  relation: Relation;
  ageYears: number | null;
  birthday: string | null;
  conditions: string[];
  allergies: string[];
  mobile: string | null;
  consent: boolean;
  medicineCount: number;
  dosesTakenToday: number;
  dosesToday: number;
};

export type FamilyList = {
  today: string;
  members: FamilyMember[];
};

export type Medicine = {
  id: string;
  memberId: string;
  productId: string | null;
  name: string;
  doseAmount: number;
  doseUnit: DoseUnit;
  food: FoodTiming;
  weekdays: string;
  startsOn: string;
  endsOn: string | null;
  stockUnits: number;
  unitsPerDose: number;
  reminders: boolean;
  note: string | null;
  times: string[];
  supplyDays: number;
};

export type MedicineInput = {
  memberId: string;
  productId: string | null;
  name: string;
  doseAmount: number;
  doseUnit: DoseUnit;
  food: FoodTiming;
  weekdays: string;
  startsOn: string;
  endsOn: string | null;
  stockUnits: number;
  reminders: boolean;
  note: string | null;
  times: string[];
};

export type MemberInput = {
  displayName: string;
  relation: Relation;
  ageYears: number | null;
  birthday: string | null;
  conditions: string[];
  allergies: string[];
  mobile: string | null;
  consent: boolean;
};

export type PrescriptionSummary = {
  id: string;
  source: string;
  issuedOn: string;
  open: boolean;
};

export type PrescriptionLine = {
  id: string;
  productId: string | null;
  name: string;
  doseLabel: string;
  scheduled: boolean;
  rx: boolean;
};

export type Prescription = {
  id: string;
  source: string;
  issuedOn: string;
  lines: PrescriptionLine[];
};

export type ScheduleLineInput = {
  lineId: string;
  doseAmount: number;
  doseUnit: DoseUnit;
  food: FoodTiming;
  weekdays: string;
  days: number;
  stockUnits: number;
  times: string[];
};

export type CatalogHit = {
  productId: string;
  name: string;
  price: number;
  image: string | null;
  rxRequired: boolean;
  marketerName: string | null;
  pack: string | null;
  productForm: string | null;
  composition: string | null;
  onlineMrp: string | null;
  onlinePrice: string | null;
};

export type CatalogPage = {
  items: CatalogHit[];
  total: number;
};

export type ProductSafety = {
  topic: string | null;
  level: string | null;
  detail: string;
};

export type ProductQuestion = {
  question: string;
  answer: string;
};

export type ProductOffer = {
  pharmacyId: string;
  pharmacyName: string;
  distanceKm: number;
  onlineMrp: string;
  onlinePrice: string;
  deliveryCharge: { amount: string; distanceKm: number };
  licenceNumber: string | null;
  pharmacistName: string | null;
  city: string | null;
  closesOn: string | null;
  closed: boolean;
};

export type ProductDetail = {
  productId: string;
  name: string;
  marketerName: string | null;
  pack: string | null;
  productForm: string | null;
  composition: string | null;
  rxRequired: boolean;
  categories: string[];
  images: string[];
  introduction: string | null;
  benefits: string | null;
  howToUse: string | null;
  ifMiss: string | null;
  storage: string | null;
  mrp: string | null;
  uses: string[];
  sideEffects: string[];
  safety: ProductSafety[];
  questions: ProductQuestion[];
  offers: ProductOffer[];
  similar: CatalogHit[];
};

export type DoseAction = 'taken' | 'skipped' | 'pending';
