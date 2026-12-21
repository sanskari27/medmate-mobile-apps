import type { ProductDetail, ProductOffer, ProductSafety } from '../../care/types/care';
import { rupeeAmount } from './copy';
import { moneyAmount } from './search';

export type ProductTab = 'overview' | 'how' | 'safety' | 'faqs';

export type DetailRow = {
  label: string;
  value: string;
};

export type Headline = {
  selling: number;
  marked: number | null;
};

export const productTabs: ProductTab[] = ['overview', 'how', 'safety', 'faqs'];

export const productTabLabel: Record<ProductTab, string> = {
  overview: 'Overview',
  how: 'How to use',
  safety: 'Safety',
  faqs: 'FAQs',
};

export const offerPreview = 3;
export const productEmpty = 'Nothing listed for this yet.';
export const productLoading = 'Loading product';
export const productFailed = 'Something went wrong';
export const productTryAgain = 'Try again';
export const productShare = 'Share';
export const productAddToCart = 'Add to cart';
export const productCompare = 'Compare pharmacies';
export const productBestPrice = 'Best price';
export const productPriceCaption = 'Price';
export const productDetails = 'Product details';
export const productSoldBy = 'Sold by';
export const productSimilarLead = 'Similar ';
export const productSimilarAccent = 'products';
export const productLicensed = 'From a licensed pharmacy';
export const productNoPrescription = 'No prescription needed';
export const productNeedsPrescription = 'Rx - Prescription needed';
export const productRxMark = 'Rx';
export const productRxNote =
  ' means this is a prescription-only medicine. By law the pharmacist can dispense it only against a valid prescription from a registered doctor, and checks it before your order leaves the store. Use it only as your doctor directs.';
export const productPriceNote = 'Prices are each pharmacy’s own, at or below MRP.';
export const productSoldNote =
  'The registered pharmacist checks every order before it leaves the store.';
export const productDisclaimer =
  'Information here is for reference and does not replace your doctor or pharmacist. Confirm the medicine, dose, and how long to take it before starting, stopping, or switching any medicine. In an emergency call 112.';

export function openProductLabel(name: string): string {
  return `Open ${name}`;
}

export function openProductPhotoLabel(name: string): string {
  return `Open ${name} photo`;
}

export function photoLabel(name: string, index: number, total: number): string {
  return `${name} photo ${index + 1} of ${total}`;
}

export function containsPack(pack: string | null): string | null {
  if (pack === null || pack.length === 0) return null;
  return `Contains ${pack}`;
}

export function eyebrow(detail: ProductDetail): string | null {
  const category = detail.categories[0] ?? null;
  const parts = [detail.marketerName, category].filter(
    (part): part is string => part !== null && part.length > 0,
  );
  return parts.length === 0 ? null : parts.join(' · ');
}

export function pharmacyInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  const first = words[0];
  if (first === undefined) return '';
  const second = words[1];
  if (second === undefined) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

export function formatKm(distanceKm: number): string {
  const rounded = Math.round(distanceKm * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text} km`;
}

export function availabilityTitle(count: number): string {
  if (count === 1) return 'Available at 1 pharmacy near you';
  return `Available at ${count} pharmacies near you`;
}

export function availabilityDetail(distanceKm: number): string {
  return `Nearest is ${formatKm(distanceKm)} away`;
}

export function deliveryFeeLabel(amount: string): string {
  const value = moneyAmount(amount);
  if (value === null || value === 0) return 'No delivery fee';
  return `${rupeeAmount(value)} delivery`;
}

export function offerSelling(offer: ProductOffer): number {
  return moneyAmount(offer.onlinePrice) ?? 0;
}

export function offerMarked(offer: ProductOffer): number | null {
  const online = moneyAmount(offer.onlineMrp);
  if (online !== null && online > offerSelling(offer)) return online;
  return null;
}

export function offerDiscount(offer: ProductOffer): number | null {
  const marked = offerMarked(offer);
  if (marked === null) return null;
  return Math.round(((marked - offerSelling(offer)) / marked) * 100);
}

export function bestOffer(offers: ProductOffer[]): ProductOffer | null {
  let best: ProductOffer | null = null;
  for (const offer of offers) {
    if (best === null || cheaper(offer, best)) best = offer;
  }
  return best;
}

function cheaper(offer: ProductOffer, best: ProductOffer): boolean {
  const gap = offerSelling(offer) - offerSelling(best);
  if (gap !== 0) return gap < 0;
  return offer.distanceKm < best.distanceKm;
}

export function showAllPharmacies(total: number): string {
  return `Show all ${total} pharmacies`;
}

export function hiddenOfferCount(total: number): number {
  return Math.max(total - offerPreview, 0);
}

export function visibleOffers(offers: ProductOffer[], expanded: boolean): ProductOffer[] {
  if (expanded) return offers;
  return offers.slice(0, offerPreview);
}

export function hoursLabel(offer: ProductOffer): string | null {
  if (offer.closed) return 'Closed now';
  if (offer.closesOn === null || offer.closesOn.length === 0) return null;
  return `Open till ${offer.closesOn}`;
}

export function licenceLabel(licence: string | null): string | null {
  if (licence === null || licence.length === 0) return null;
  return `Drug licence ${licence}`;
}

export function pharmacistLabel(name: string | null): string | null {
  if (name === null || name.length === 0) return null;
  return `Pharmacist ${name}`;
}

export function headline(detail: ProductDetail): Headline {
  const offer = bestOffer(detail.offers);
  const catalog = moneyAmount(detail.mrp);
  if (offer === null) return { selling: catalog ?? 0, marked: null };
  const selling = moneyAmount(offer.onlinePrice) ?? catalog ?? 0;
  const online = moneyAmount(offer.onlineMrp);
  if (online !== null && online > selling) return { selling, marked: online };
  if (catalog !== null && catalog > selling) return { selling, marked: catalog };
  return { selling, marked: null };
}

export function headlineDiscount(price: Headline): number | null {
  if (price.marked === null || price.marked <= 0 || price.selling >= price.marked) return null;
  return Math.round(((price.marked - price.selling) / price.marked) * 100);
}

export function offLabel(percent: number): string {
  return `${percent}% OFF`;
}

export function saveLabel(amount: number): string {
  return `You save ${rupeeAmount(amount)}`;
}

export function taxLabel(amount: number): string {
  return `MRP ${rupeeAmount(amount)} inclusive of all taxes`;
}

export function detailRows(detail: ProductDetail): DetailRow[] {
  const price = headline(detail);
  const marked = price.marked ?? moneyAmount(detail.mrp);
  const rows: DetailRow[] = [];
  pushRow(rows, 'Salt and strength', detail.composition);
  pushRow(rows, 'Pack size', detail.pack);
  pushRow(rows, 'Form', detail.productForm);
  rows.push({ label: 'Prescription', value: detail.rxRequired ? 'Required' : 'Not required' });
  pushRow(rows, 'Marketed by', detail.marketerName);
  if (marked !== null)
    rows.push({ label: 'MRP', value: `${rupeeAmount(marked)} (inclusive of all taxes)` });
  return rows;
}

export function overviewLines(detail: ProductDetail): string[] {
  return present(detail.introduction, detail.benefits, ...detail.uses);
}

export function howToUseLines(detail: ProductDetail): string[] {
  return present(detail.howToUse, detail.ifMiss);
}

export function safetyLines(detail: ProductDetail): string[] {
  const notes = detail.safety.map(safetyLine).filter((line): line is string => line !== null);
  const storage =
    detail.storage === null || detail.storage.length === 0 ? [] : [`Storage: ${detail.storage}`];
  return [...notes, ...detail.sideEffects.filter((line) => line.length > 0), ...storage];
}

export function tabLines(detail: ProductDetail, tab: ProductTab): string[] {
  if (tab === 'overview') return overviewLines(detail);
  if (tab === 'how') return howToUseLines(detail);
  if (tab === 'safety') return safetyLines(detail);
  return [];
}

function safetyLine(note: ProductSafety): string | null {
  if (note.detail.length === 0) return null;
  const topic = note.topic ?? '';
  const level = note.level ?? '';
  if (topic.length === 0 && level.length === 0) return note.detail;
  if (level.length === 0) return `${topic}: ${note.detail}`;
  if (topic.length === 0) return `${level}: ${note.detail}`;
  return `${topic} (${level}): ${note.detail}`;
}

function present(...lines: (string | null)[]): string[] {
  return lines.filter((line): line is string => line !== null && line.length > 0);
}

function pushRow(rows: DetailRow[], label: string, value: string | null) {
  if (value === null || value.length === 0) return;
  rows.push({ label, value });
}
