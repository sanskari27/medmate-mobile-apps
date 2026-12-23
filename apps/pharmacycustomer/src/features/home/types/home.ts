export type SectionImage = {
  contentType: string;
  url: string;
};

export type SectionCategoryImage = {
  id: string;
  contentType: string;
  url: string;
};

export type SectionCategory = {
  id: string;
  category: string;
  position: number;
  images: SectionCategoryImage[];
};

export type AppSection = {
  id: string;
  title: string;
  position: number;
  image: SectionImage;
  banner: SectionImage;
  categories: SectionCategory[];
};

export function pharmacyTitle(name: string | null, fallback: string): string {
  return name || fallback;
}

export function pharmacyInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  const first = words[0];
  if (first === undefined) return '';
  const humps = first.match(/[A-Z]/g);
  if (humps !== null && humps.length >= 2) return `${humps[0]}${humps[1]}`;
  const second = words[1];
  if (second !== undefined) return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
  return first.slice(0, 2).toUpperCase();
}

export type CouponBanner = {
  contentType: string;
  url: string;
};

export type WalletSnapshot = {
  balance: number;
  referralCode: string;
  referrerCode: string | null;
};

export type HomeCoupon = {
  id: string;
  title: string;
  code: string;
  banner: CouponBanner;
};

export type OpeningHour = {
  day: string;
  closed: boolean;
  opensAt: string | null;
  closesAt: string | null;
};

export type DeliveryCharge = {
  amount: string;
  distanceKm: number;
};

export type PharmacyImage = {
  url: string;
};

export type NearbyPharmacy = {
  pharmacyId: string;
  name: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number;
  acceptOnlineOrders: boolean;
  licenceNumber: string | null;
  pharmacistName: string | null;
  openingHours: OpeningHour[];
  closed: boolean;
  closesOn: string | null;
  opensAt: string | null;
  deliveryCharge: DeliveryCharge | null;
  image: PharmacyImage | null;
  banner: PharmacyImage | null;
  openAllHours: boolean;
};
