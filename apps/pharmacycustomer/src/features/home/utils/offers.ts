import type { NearbyPharmacy } from '../types/home';
import type { StoreCoupon } from '../types/shelf';
import { offersFailed, offersFlatNeed, offersOff, offersPercentNeed, rupeeAmount } from './copy';
import { moneyAmount } from './search';

export type OfferRead = (pharmacyId: string) => Promise<StoreCoupon[]>;

export async function collectOffers(
  pharmacies: NearbyPharmacy[],
  read: OfferRead,
): Promise<StoreCoupon[]> {
  const online = pharmacies.filter((pharmacy) => pharmacy.acceptOnlineOrders);
  return readCoupons(
    online.map((pharmacy) => pharmacy.pharmacyId),
    read,
  );
}

export async function readCoupons(pharmacyIds: string[], read: OfferRead): Promise<StoreCoupon[]> {
  if (pharmacyIds.length === 0) return [];
  const lists = await Promise.all(
    pharmacyIds.map(async (pharmacyId) => {
      try {
        return await read(pharmacyId);
      } catch {
        return null;
      }
    }),
  );
  if (lists.every((list) => list === null)) throw new Error(offersFailed);
  const seen = new Set<string>();
  const coupons: StoreCoupon[] = [];
  for (const list of lists) {
    if (list === null) continue;
    for (const coupon of list) {
      if (seen.has(coupon.id)) continue;
      seen.add(coupon.id);
      coupons.push(coupon);
    }
  }
  return coupons;
}

export function bestCouponId(coupons: StoreCoupon[]): string | null {
  let best: StoreCoupon | null = null;
  for (const coupon of coupons) {
    if (best === null || ranksAbove(coupon, best)) best = coupon;
  }
  return best === null ? null : best.id;
}

export function couponFigure(coupon: StoreCoupon): string {
  const amount = shownAmount(coupon.discountValue);
  if (coupon.discountType === 'pct') return `${plainAmount(amount)}%`;
  return rupeeAmount(amount);
}

export function couponOffLabel(coupon: StoreCoupon): string {
  return `${couponFigure(coupon)} ${offersOff}`;
}

export function couponRequirement(coupon: StoreCoupon): string {
  if (coupon.discountType === 'pct') return offersPercentNeed;
  return offersFlatNeed;
}

export function normalizeCode(value: string): string {
  return value.trim().toUpperCase();
}

export function sameCode(code: string, saved: string | null): boolean {
  if (saved === null) return false;
  return normalizeCode(code) === normalizeCode(saved);
}

function ranksAbove(coupon: StoreCoupon, best: StoreCoupon): boolean {
  if (coupon.discountType !== best.discountType) return coupon.discountType === 'pct';
  return shownAmount(coupon.discountValue) > shownAmount(best.discountValue);
}

function shownAmount(value: string): number {
  const amount = moneyAmount(value);
  if (amount === null) return 0;
  return amount;
}

function plainAmount(amount: number): string {
  if (Number.isInteger(amount)) return String(amount);
  return amount.toFixed(2).replace(/\.?0+$/, '');
}
