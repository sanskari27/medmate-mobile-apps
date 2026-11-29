import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import type { StoreCoupon } from '../../types/shelf';
import {
  cartClearCoupon,
  cartOfferBest,
  cartOfferSaveHint,
  cartOffersEmpty,
  cartOffersNote,
  cartViewAllOffers,
} from '../../utils/copy';
import { couponFigure } from '../../utils/offers';
import { CartOffers } from './CartOffers';

const percent: StoreCoupon = {
  id: 'c1',
  code: 'MEDMATE25',
  title: '25% off health products',
  discountType: 'pct',
  discountValue: '25.00',
};

const flat: StoreCoupon = {
  id: 'c2',
  code: 'FLAT50',
  title: 'Flat ₹50 off',
  discountType: 'flat',
  discountValue: '50.00',
};

describe('CartOffers', () => {
  it('shows empty copy and opens the full list', () => {
    const onViewAll = jest.fn();
    const view = renderWithStore(
      <CartOffers
        coupons={[]}
        appliedCode={null}
        appliedProblem={null}
        discount="0.00"
        busy={false}
        onViewAll={onViewAll}
        onApply={jest.fn()}
        onClear={jest.fn()}
      />,
    );
    expect(view.getByText(cartOffersEmpty)).toBeTruthy();
    expect(view.getByText(cartOffersNote)).toBeTruthy();
    fireEvent.press(view.getAllByLabelText(cartViewAllOffers)[0]!);
    expect(onViewAll).toHaveBeenCalled();
  });

  it('highlights the best ticket and applies or clears', () => {
    const onApply = jest.fn();
    const onClear = jest.fn();
    const view = renderWithStore(
      <CartOffers
        coupons={[percent, flat]}
        appliedCode={null}
        appliedProblem={null}
        discount="0.00"
        busy={false}
        onViewAll={jest.fn()}
        onApply={onApply}
        onClear={onClear}
      />,
    );
    expect(view.getByText(cartOfferBest)).toBeTruthy();
    expect(view.getByText(cartOfferSaveHint(couponFigure(percent)))).toBeTruthy();
    fireEvent.press(view.getByLabelText(/MEDMATE25/));
    expect(onApply).toHaveBeenCalledWith('MEDMATE25');

    const applied = renderWithStore(
      <CartOffers
        coupons={[percent]}
        appliedCode="MEDMATE25"
        appliedProblem={null}
        discount="27.00"
        busy={false}
        onViewAll={jest.fn()}
        onApply={onApply}
        onClear={onClear}
      />,
    );
    fireEvent.press(applied.getByLabelText(cartClearCoupon));
    expect(onClear).toHaveBeenCalled();
  });

  it('shows an applied code that is not in the rail and surfaces the problem', () => {
    const view = renderWithStore(
      <CartOffers
        coupons={[]}
        appliedCode="SAVE25"
        appliedProblem="Almost"
        discount="0.00"
        busy={true}
        onViewAll={jest.fn()}
        onApply={jest.fn()}
        onClear={jest.fn()}
      />,
    );
    expect(view.getByText('SAVE25')).toBeTruthy();
    expect(view.getByText('Almost')).toBeTruthy();
    expect(view.getByLabelText(cartClearCoupon).props.accessibilityState?.disabled).toBe(true);
  });
});
