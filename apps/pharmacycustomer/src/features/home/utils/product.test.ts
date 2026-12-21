import type { ProductDetail, ProductOffer } from '../../care/types/care';
import { rupeeAmount } from './copy';
import {
  availabilityDetail,
  availabilityTitle,
  containsPack,
  deliveryFeeLabel,
  detailRows,
  eyebrow,
  formatKm,
  bestOffer,
  headline,
  headlineDiscount,
  hiddenOfferCount,
  hoursLabel,
  howToUseLines,
  licenceLabel,
  offLabel,
  offerDiscount,
  offerMarked,
  offerSelling,
  overviewLines,
  pharmacyInitials,
  pharmacistLabel,
  safetyLines,
  saveLabel,
  showAllPharmacies,
  tabLines,
  taxLabel,
  openProductLabel,
  openProductPhotoLabel,
  visibleOffers,
} from './product';

function offer(extra: Partial<ProductOffer> = {}): ProductOffer {
  return {
    pharmacyId: 'p1',
    pharmacyName: 'HealthFirst Chemist',
    distanceKm: 0.8,
    onlineMrp: '44.00',
    onlinePrice: '38.00',
    deliveryCharge: { amount: '0.00', distanceKm: 0.8 },
    licenceNumber: 'KA-1',
    pharmacistName: 'Meena Rao',
    city: 'Bengaluru',
    closesOn: '21:00',
    closed: false,
    ...extra,
  };
}

function detail(extra: Partial<ProductDetail> = {}): ProductDetail {
  return {
    productId: 'MOOV1',
    name: 'Moov',
    marketerName: 'Reckitt',
    pack: 'Tube of 10 gm Gel',
    productForm: 'Gel',
    composition: 'Diclofenac (1% w/w)',
    rxRequired: false,
    categories: ['Fever & Pain'],
    images: [],
    introduction: 'Soothes pain',
    benefits: 'Cooling relief',
    howToUse: 'Apply a thin layer',
    ifMiss: 'Apply when you remember',
    storage: 'Keep cool',
    mrp: '44.00',
    uses: ['Muscle pain'],
    sideEffects: ['Mild burning'],
    safety: [{ topic: 'Pregnancy', level: 'caution', detail: 'Ask a doctor' }],
    questions: [{ question: 'How often?', answer: 'Twice a day' }],
    offers: [offer()],
    similar: [],
    ...extra,
  };
}

describe('product page copy', () => {
  it('formats price, pharmacies, and the text tabs', () => {
    const price = headline(detail());
    expect(price).toEqual({ selling: 38, marked: 44 });
    expect(headlineDiscount(price)).toBe(14);
    expect(offLabel(14)).toBe('14% OFF');
    expect(saveLabel(6)).toBe(`You save ${rupeeAmount(6)}`);
    expect(taxLabel(44)).toBe(`MRP ${rupeeAmount(44)} inclusive of all taxes`);
    expect(containsPack('Tube of 10 gm Gel')).toBe('Contains Tube of 10 gm Gel');
    expect(containsPack(null)).toBeNull();
    expect(containsPack('')).toBeNull();
    expect(eyebrow(detail())).toBe('Reckitt · Fever & Pain');
    expect(eyebrow(detail({ marketerName: null, categories: [] }))).toBeNull();
    expect(eyebrow(detail({ marketerName: '', categories: [''] }))).toBeNull();
    expect(pharmacyInitials('HealthFirst Chemist')).toBe('HC');
    expect(pharmacyInitials('Savlon')).toBe('SA');
    expect(pharmacyInitials('   ')).toBe('');
    expect(formatKm(0.84)).toBe('0.8 km');
    expect(formatKm(2)).toBe('2 km');
    expect(availabilityTitle(1)).toBe('Available at 1 pharmacy near you');
    expect(availabilityTitle(6)).toBe('Available at 6 pharmacies near you');
    expect(availabilityDetail(0.8)).toBe('Nearest is 0.8 km away');
    expect(deliveryFeeLabel('0.00')).toBe('No delivery fee');
    expect(deliveryFeeLabel('nope')).toBe('No delivery fee');
    expect(deliveryFeeLabel('20.00')).toBe(`${rupeeAmount(20)} delivery`);
    expect(showAllPharmacies(6)).toBe('Show all 6 pharmacies');
    expect(hiddenOfferCount(2)).toBe(0);
    expect(hiddenOfferCount(4)).toBe(1);
    const offers = [
      offer(),
      offer({ pharmacyId: 'p2' }),
      offer({ pharmacyId: 'p3' }),
      offer({ pharmacyId: 'p4' }),
    ];
    expect(visibleOffers(offers, false)).toHaveLength(3);
    expect(visibleOffers(offers, true)).toHaveLength(4);
    expect(hoursLabel(offer())).toBe('Open till 21:00');
    expect(hoursLabel(offer({ closed: true }))).toBe('Closed now');
    expect(hoursLabel(offer({ closesOn: null }))).toBeNull();
    expect(hoursLabel(offer({ closesOn: '' }))).toBeNull();
    expect(licenceLabel('KA-1')).toBe('Drug licence KA-1');
    expect(licenceLabel(null)).toBeNull();
    expect(licenceLabel('')).toBeNull();
    expect(pharmacistLabel('Meena Rao')).toBe('Pharmacist Meena Rao');
    expect(pharmacistLabel(null)).toBeNull();
    expect(pharmacistLabel('')).toBeNull();
    expect(detailRows(detail()).map((row) => row.label)).toEqual([
      'Salt and strength',
      'Pack size',
      'Form',
      'Prescription',
      'Marketed by',
      'MRP',
    ]);
    expect(detailRows(detail({ rxRequired: true }))[3]?.value).toBe('Required');
    expect(detailRows(detail({ rxRequired: false }))[3]?.value).toBe('Not required');
    expect(
      detailRows(
        detail({
          composition: null,
          pack: '',
          productForm: null,
          marketerName: null,
          mrp: null,
          offers: [],
        }),
      ).map((row) => row.label),
    ).toEqual(['Prescription']);
    expect(overviewLines(detail())).toEqual(['Soothes pain', 'Cooling relief', 'Muscle pain']);
    expect(overviewLines(detail({ introduction: null, benefits: '', uses: [] }))).toEqual([]);
    expect(howToUseLines(detail())).toEqual(['Apply a thin layer', 'Apply when you remember']);
    expect(howToUseLines(detail({ howToUse: null, ifMiss: '' }))).toEqual([]);
    expect(safetyLines(detail())).toEqual([
      'Pregnancy (caution): Ask a doctor',
      'Mild burning',
      'Storage: Keep cool',
    ]);
    expect(
      safetyLines(
        detail({
          safety: [{ topic: null, level: null, detail: 'External' }],
          sideEffects: [''],
          storage: null,
        }),
      ),
    ).toEqual(['External']);
    expect(
      safetyLines(
        detail({
          safety: [{ topic: 'Skin', level: null, detail: 'Patch test' }],
          sideEffects: [],
          storage: '',
        }),
      ),
    ).toEqual(['Skin: Patch test']);
    expect(
      safetyLines(
        detail({
          safety: [{ topic: null, level: 'mild', detail: 'Sting' }],
          sideEffects: [],
          storage: null,
        }),
      ),
    ).toEqual(['mild: Sting']);
    expect(
      safetyLines(
        detail({
          safety: [{ topic: 'Skin', level: 'mild', detail: '' }],
          sideEffects: [],
          storage: null,
        }),
      ),
    ).toEqual([]);
    expect(tabLines(detail(), 'overview')[0]).toBe('Soothes pain');
    expect(tabLines(detail(), 'how')[0]).toBe('Apply a thin layer');
    expect(tabLines(detail(), 'safety')[0]).toBe('Pregnancy (caution): Ask a doctor');
    expect(tabLines(detail(), 'faqs')).toEqual([]);
    expect(headline(detail({ offers: [] }))).toEqual({ selling: 44, marked: null });
    expect(headline(detail({ offers: [], mrp: null }))).toEqual({ selling: 0, marked: null });
    expect(
      headline(
        detail({ offers: [offer({ onlinePrice: 'nope', onlineMrp: 'nope' })], mrp: '50.00' }),
      ),
    ).toEqual({
      selling: 50,
      marked: null,
    });
    expect(
      headline(
        detail({ offers: [offer({ onlinePrice: '40.00', onlineMrp: '40.00' })], mrp: '50.00' }),
      ),
    ).toEqual({
      selling: 40,
      marked: 50,
    });
    expect(
      headline(
        detail({ offers: [offer({ onlinePrice: 'nope', onlineMrp: 'nope' })], mrp: 'nope' }),
      ),
    ).toEqual({
      selling: 0,
      marked: null,
    });
    expect(headlineDiscount({ selling: 10, marked: null })).toBeNull();
    expect(headlineDiscount({ selling: 10, marked: 0 })).toBeNull();
    expect(headlineDiscount({ selling: 10, marked: 10 })).toBeNull();
    const nearer = offer({ pharmacyId: 'near', onlinePrice: '40.00', distanceKm: 0.4 });
    const cheaperOffer = offer({
      pharmacyId: 'low',
      onlinePrice: '30.00',
      onlineMrp: '44.00',
      distanceKm: 3,
    });
    const samePrice = offer({ pharmacyId: 'far', onlinePrice: '40.00', distanceKm: 2 });
    expect(bestOffer([])).toBeNull();
    expect(bestOffer([nearer, cheaperOffer, samePrice])?.pharmacyId).toBe('low');
    expect(bestOffer([samePrice, nearer])?.pharmacyId).toBe('near');
    expect(bestOffer([nearer, samePrice])?.pharmacyId).toBe('near');
    expect(offerSelling(offer({ onlinePrice: 'nope' }))).toBe(0);
    expect(offerMarked(offer())).toBe(44);
    expect(offerMarked(offer({ onlineMrp: '30.00' }))).toBeNull();
    expect(offerMarked(offer({ onlineMrp: 'nope' }))).toBeNull();
    expect(offerDiscount(offer())).toBe(14);
    expect(offerDiscount(offer({ onlineMrp: '38.00' }))).toBeNull();
    expect(openProductLabel('Moov')).toBe('Open Moov');
    expect(openProductPhotoLabel('Moov')).toBe('Open Moov photo');
    expect(headline(detail({ offers: [nearer, cheaperOffer] }))).toEqual({
      selling: 30,
      marked: 44,
    });
  });
});
