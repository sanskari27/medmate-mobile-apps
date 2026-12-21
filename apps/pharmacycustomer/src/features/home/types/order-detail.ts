export type OrderLine = {
  id?: string | null;
  orderId?: string | null;
  pharmacyId: string;
  productId: string;
  name: string;
  image: string | null;
  qty: number;
  unitPrice: string;
  lineTotal: string;
  requiresPrescription: boolean;
};

export type OrderPharmacy = {
  orderId?: string | null;
  pharmacyId: string;
  name: string | null;
  distanceKm: number | null;
  drugLicenceNo: string | null;
  pharmacistName: string | null;
  merchandise: string;
  /** Delivery share. The server now sends this on the order as deliveryFee. */
  delivery: string;
  discount: string;
  payable: string;
  platformFee?: string;
  extraFee?: string;
  walletSpent?: number;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type OrderEvent = {
  status: string;
  occurredAt: string;
};

export type OrderAddress = {
  label: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  pincode: string;
  receiverName: string;
  receiverPhone: string;
  latitude?: number | null;
  longitude?: number | null;
};

export type OrderRider = {
  accountId?: string | null;
  phone: string | null;
  displayName: string | null;
};

export type OrderEta = {
  distanceKm: number | null;
  minutesLow: number | null;
  minutesHigh: number | null;
};

export type OrderReward = {
  earned: number;
  walletBalance: number;
};

export type OrderListStats = {
  orders: number;
  active: number;
  spentOnDelivered: string;
};

export type CustomerOrderList = {
  orders: CustomerOrder[];
  stats: OrderListStats;
};

export type OrderPayment = {
  provider: string;
  status: string;
  environment: 'sandbox' | 'production' | null;
  orderId: string;
  sessionId: string | null;
};

export type OrderCustomer = {
  accountId: string | null;
  phone: string | null;
  displayName: string | null;
};

export type CustomerOrder = {
  id: string;
  status: string;
  statusNote: string | null;
  paymentMethod: string;
  deliveryType: string;
  couponCode: string | null;
  prescriptionUploadId: string | null;
  prescriptionFileName?: string | null;
  prescriptionContentType?: string | null;
  paymentStatus?: string | null;
  lines: OrderLine[];
  pharmacies: OrderPharmacy[];
  address: OrderAddress | null;
  customer?: OrderCustomer | null;
  deliveryInstructions: string | null;
  eta: OrderEta;
  reward: OrderReward;
  currency: string;
  merchandise: string;
  /** Kept for the screens. Filled from deliveryFee when the server uses that name. */
  delivery: string;
  deliveryFee?: string;
  discount: string;
  taxTotal: string;
  platformFee: string;
  extraFee?: string;
  handlingFee: string;
  codFee: string;
  instantFee: string;
  payable: string;
  walletSpent?: number;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
  payment: OrderPayment | null;
  /** Every order created from the same payment. Present when a checkout used more than one pharmacy. */
  checkoutOrderIds?: string[];
  /** Set once a rider has claimed the order. */
  rider?: OrderRider | null;
  /** Four-digit code the customer gives the rider at the door. */
  deliveryOtp?: string | null;
  deliveryOtpMatched?: boolean;
  handedTo?: string | null;
  handedToName?: string | null;
};

/** @deprecated Use CustomerOrder — kept as an alias for checkout thunk typing. */
export type PlacedOrder = CustomerOrder;
