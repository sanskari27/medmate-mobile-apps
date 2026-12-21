import {
  categoryCatalogLine,
  categoryMoreLabel,
  offersApplyLabel,
  offersAppliedLabel,
  offersFailure,
  offersFailed,
  offersLead,
  offersNeedAddress,
  offersNoneLead,
  offersTermsLabel,
  productCount,
} from './copy';

describe('home offer copy', () => {
  it('formats catalogue and offer leads', () => {
    expect(productCount(1)).toBe('1 product');
    expect(categoryCatalogLine(1, 1)).toBe('1 product · 1 brand');
    expect(categoryCatalogLine(2, 3)).toBe('2 products · 3 brands');
    expect(categoryMoreLabel(1)).toBe('Show 1 more');
    expect(categoryMoreLabel(4)).toBe('Show 4 more');
    expect(offersLead(false, 0)).toBe(offersNeedAddress);
    expect(offersLead(true, 0)).toBe(offersNoneLead);
    expect(offersLead(true, 1)).toBe('1 coupon · one coupon per order');
    expect(offersLead(true, 2)).toBe('2 coupons · one coupon per order');
    expect(offersApplyLabel('SAVE')).toBe('Apply SAVE');
    expect(offersAppliedLabel('SAVE')).toBe('Applied SAVE');
    expect(offersTermsLabel('SAVE')).toBe('Terms for SAVE');
    expect(offersFailure(undefined)).toBe(offersFailed);
    expect(offersFailure('Nope')).toBe('Nope');
  });
});
