import {
  cartBlockerHint,
  cartEmptyTitle,
  cartItemsAt,
  cartNoAddress,
  cartNoStacks,
  cartOfferSaveHint,
  cartOfferSavedHint,
  cartOfferTap,
  cartPaymentLabel,
  cartPlaceBlocked,
  cartRxAttached,
  cartRxAttachmentBody,
  cartRxNeed,
  cartRxPendingBody,
  cartRxPendingPlaceHint,
  cartRxRejected,
  cartRxRejectedBody,
  cartRxRequired,
  cartToPayLine,
  cartUnfulfillable,
  cartUploadRxPromptBody,
} from './copy';

describe('cart copy helpers', () => {
  it('formats item and rx lines', () => {
    expect(cartItemsAt(1, null)).toBe('1 item');
    expect(cartItemsAt(2, 'HealthFirst')).toBe('2 items · HealthFirst');
    expect(cartRxNeed(1)).toContain('1 medicine');
    expect(cartRxNeed(3)).toContain('3 medicines');
  });

  it('formats offer save hints', () => {
    expect(cartOfferSaveHint('25%')).toBe(`Save 25% · ${cartOfferTap}`);
    expect(cartOfferSavedHint('₹27')).toBe('Saved ₹27');
  });

  it('formats unfulfillable and blocker hints', () => {
    expect(cartUnfulfillable([])).toBe(cartNoStacks);
    expect(cartUnfulfillable(['A'])).toContain('A');
    expect(cartUnfulfillable(['A', 'B'])).toContain('2 items');
    expect(cartBlockerHint(['EMPTY_CART'])).toBe(cartEmptyTitle);
    expect(cartBlockerHint(['SELECT_ADDRESS'])).toBe(cartNoAddress);
    expect(cartBlockerHint(['NO_STACK'])).toBe(cartNoStacks);
    expect(cartBlockerHint(['PRESCRIPTION_REQUIRED'])).toBe(cartRxRequired);
    expect(cartBlockerHint(['PRESCRIPTION_REQUIRED'], ['PENDING_VERIFICATION'])).toBe(
      cartRxRequired,
    );
    expect(cartBlockerHint(['PRESCRIPTION_REQUIRED'], ['REJECTED'])).toBe(cartRxRejected);
    expect(cartBlockerHint(['SELECT_DELIVERY_TYPE'])).toContain('delivery speed');
    expect(cartBlockerHint(['SELECT_PAYMENT_METHOD'])).toContain('payment method');
    expect(cartBlockerHint(['OTHER'])).toBe(cartPlaceBlocked);
  });

  it('formats prescription attachment body from cart statuses', () => {
    expect(cartRxAttachmentBody([])).toBe(cartUploadRxPromptBody);
    expect(cartRxAttachmentBody(['NOT_UPLOADED'])).toBe(cartUploadRxPromptBody);
    expect(cartRxAttachmentBody(['PENDING_VERIFICATION'])).toBe(cartRxPendingBody);
    expect(cartRxAttachmentBody(['REJECTED'])).toBe(cartRxRejectedBody);
    expect(cartRxAttachmentBody(['VERIFIED'])).toBe(cartRxAttached);
    expect(cartRxPendingPlaceHint).toContain('under confirmation');
  });

  it('formats payment labels', () => {
    expect(cartPaymentLabel('COD')).toBe('CASH');
    expect(cartPaymentLabel('UPI')).toBe('UPI');
    expect(cartPaymentLabel('CARD')).toBe('CARD');
    expect(cartPaymentLabel(null)).toBe('—');
    expect(cartToPayLine('COD', '₹10')).toContain('CASH');
  });
});
