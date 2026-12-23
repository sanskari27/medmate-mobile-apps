export type CartLine = {
  productId: string;
  name: string;
  image: string | null;
  qty: number;
  assignedPharmacyId: string | null;
  onlineMrp: string | null;
  onlinePrice: string | null;
  lineTotal: string | null;
  available: boolean;
  requiresPrescription: boolean;
};

export type CartStackPharmacy = {
  pharmacyId: string;
  name: string;
  distanceKm: number | null;
  deliveryAmount: string;
  payable: string;
  problem: string | null;
};

export type CartStack = {
  rank: number;
  pharmacyCount: number;
  pharmacies: CartStackPharmacy[];
  estimatedTotal: string;
  selected: boolean;
};

export type CartPrescription = {
  required: boolean;
  statuses: string[];
};

export type CartTotals = {
  merchandise: string;
  delivery: string;
  discount: string;
  taxTotal: string;
  platformFee: string;
  handlingFee: string;
  codFee: string;
  instantFee: string;
  payable: string;
};

export type PaymentType = 'COD' | 'UPI' | 'CARD';
export type DeliveryKind = 'STANDARD' | 'INSTANT';

export type PaymentOption = {
  type: string;
  enabled: boolean;
  reason: string | null;
};

export type DeliveryOption = {
  type: string;
  enabled: boolean;
  fee: string;
  reason: string | null;
};

export type CartDetail = {
  lines: CartLine[];
  stacks: CartStack[];
  unfulfillableItems: string[];
  couponCode: string | null;
  couponProblem: string | null;
  prescription: CartPrescription;
  totals: CartTotals;
  paymentMethods: PaymentOption[];
  deliveryTypes: DeliveryOption[];
  selectionSource: string | null;
  notice: string | null;
  checkoutAllowed: boolean;
  checkoutBlockers: string[];
  paymentMethod: string | null;
  deliveryType: string | null;
  prescriptionUploadId: string | null;
  opensAt: string | null;
};

export type { CustomerOrder as PlacedOrder } from './order-detail';
