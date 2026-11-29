import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import type { StoreCoupon } from '../../types/shelf';
import {
  offersOff,
  offersRailAccent,
  offersRailEmpty,
  offersRailNote,
  offersRailTitle,
  seeAllOffers,
} from '../../utils/copy';
import { couponFigure, couponOffLabel } from '../../utils/offers';
import { OffersRail } from './OffersRail';

const percent: StoreCoupon = {
  id: 'c1',
  code: 'MEDMATE25',
  title: '25% off health products on your first order',
  discountType: 'pct',
  discountValue: '25.00',
};

const flat: StoreCoupon = {
  id: 'c2',
  code: 'FLAT50',
  title: 'Flat ₹50 off on orders above ₹399',
  discountType: 'flat',
  discountValue: '50.00',
};

describe('OffersRail', () => {
  it('shows an empty line and still opens the full offers list', () => {
    const onSeeAll = jest.fn();
    const view = renderWithStore(<OffersRail coupons={[]} onSeeAll={onSeeAll} />);
    expect(view.getByText(offersRailTitle)).toBeTruthy();
    expect(view.getByText(offersRailAccent)).toBeTruthy();
    expect(view.getByText(offersRailEmpty)).toBeTruthy();
    expect(view.getByText(offersRailNote)).toBeTruthy();
    fireEvent.press(view.getByLabelText(`${seeAllOffers}. ${offersRailTitle}`));
    expect(onSeeAll).toHaveBeenCalledTimes(1);
  });

  it('scrolls ticket cards and opens offers from a card or see all', () => {
    const onSeeAll = jest.fn();
    const view = renderWithStore(<OffersRail coupons={[percent, flat]} onSeeAll={onSeeAll} />);
    expect(view.getByText(couponFigure(percent))).toBeTruthy();
    expect(view.getByText(couponFigure(flat))).toBeTruthy();
    expect(view.getAllByText(offersOff)).toHaveLength(2);
    expect(view.getByText(percent.code)).toBeTruthy();
    expect(view.getByText(flat.code)).toBeTruthy();
    expect(view.getByText(percent.title)).toBeTruthy();
    expect(view.getByText(flat.title)).toBeTruthy();
    expect(view.queryByText(offersRailEmpty)).toBeNull();

    fireEvent.press(
      view.getByLabelText(`${couponOffLabel(percent)}. ${percent.code}. ${percent.title}`),
    );
    fireEvent.press(view.getByLabelText(`${couponOffLabel(flat)}. ${flat.code}. ${flat.title}`));
    fireEvent.press(view.getByLabelText(`${seeAllOffers}. ${offersRailTitle}`));
    expect(onSeeAll).toHaveBeenCalledTimes(3);
  });
});
