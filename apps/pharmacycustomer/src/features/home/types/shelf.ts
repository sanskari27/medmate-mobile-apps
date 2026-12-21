export type ShelfRx = 'all' | 'otc' | 'required';

export type ShelfItem = {
  productId: string;
  name: string | null;
  displayName: string | null;
  image: string | null;
  rxRequired: boolean;
  pack: string | null;
  category: string;
  onlineMrp: string;
  onlinePrice: string;
};

export type ShelfCategory = {
  name: string;
  total: number;
};

export type PharmacyShelf = {
  categories: ShelfCategory[];
  items: ShelfItem[];
  page: number;
  size: number;
  total: number;
};

export type CouponDiscount = 'pct' | 'flat';

export type StoreCoupon = {
  id: string;
  code: string;
  title: string;
  discountType: CouponDiscount;
  discountValue: string;
  banner?: { contentType: string; url: string } | null;
};

export type ShelfRequest = {
  pharmacyId: string;
  query: string;
  rx: ShelfRx;
  category: string | null;
  page: number;
};
