import { Dimensions, Image } from 'react-native';
import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import type { HomeCoupon } from '../../types/home';
import {
  categoryChipLabel,
  deliveryLine,
  offersLabel,
  homeAll,
  searchLabel,
  searchUpload,
  sourceAction,
  sourceEyebrow,
  sourceNote,
  sourceTitle,
} from '../../utils/copy';
import { bannerPage, HomeHero, slideLabel } from './HomeHero';

const coupon: HomeCoupon = {
  id: 'coupon-1',
  title: 'Flat 25% off',
  code: 'SAVE25',
  banner: { contentType: 'image/png', url: 'https://cdn.example/save.png' },
};

const base = {
  minutes: null,
  categories: [],
  onSearchPress: jest.fn(),
  onUploadPress: jest.fn(),
  onCategoryPress: jest.fn(),
};

describe('HomeHero', () => {
  it('maps a banner page from the scroll offset', () => {
    expect(bannerPage(0, 0)).toBe(0);
    expect(bannerPage(-20, 100)).toBe(0);
    expect(bannerPage(80, 100)).toBe(1);
    expect(slideLabel(0)).toBe('Slide 1');
  });

  it('keeps the source request as the only slide when there are no coupons', () => {
    const onSearchPress = jest.fn();
    const onUploadPress = jest.fn();
    const onRequestPress = jest.fn();
    const onCategoryPress = jest.fn();
    const view = renderWithStore(
      <HomeHero
        minutes={20}
        categories={['Pain', 'Vitamins']}
        coupons={[]}
        onSearchPress={onSearchPress}
        onUploadPress={onUploadPress}
        onRequestPress={onRequestPress}
        onCategoryPress={onCategoryPress}
      />,
    );
    expect(view.getByText(deliveryLine(20))).toBeTruthy();
    expect(view.getByText(searchLabel)).toBeTruthy();
    expect(view.getByText(sourceEyebrow)).toBeTruthy();
    expect(view.getByText(sourceTitle)).toBeTruthy();
    expect(view.getByText(sourceNote)).toBeTruthy();
    expect(view.queryByLabelText(slideLabel(0))).toBeNull();
    expect(view.getByText(homeAll)).toBeTruthy();
    fireEvent.press(view.getByLabelText(searchUpload));
    expect(onUploadPress).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(searchLabel));
    expect(onSearchPress).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(sourceAction));
    expect(onRequestPress).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(categoryChipLabel('Vitamins')));
    expect(onCategoryPress).toHaveBeenCalledWith('Vitamins');
  });

  it('shows coupon banners and leaves the source request as the last slide', () => {
    const view = renderWithStore(<HomeHero {...base} coupons={[coupon]} />);
    fireEvent.press(view.getByLabelText(coupon.title));
    fireEvent.press(view.getByLabelText(sourceAction));
    expect(view.getByLabelText(coupon.title)).toBeTruthy();
    expect(view.getByText(sourceTitle)).toBeTruthy();
    expect(view.getByLabelText(slideLabel(0)).props.accessibilityState).toEqual({ selected: true });
    expect(view.getByLabelText(slideLabel(1)).props.accessibilityState).toEqual({
      selected: false,
    });
    fireEvent(view.getByLabelText(offersLabel), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: Dimensions.get('window').width } },
    });
    expect(view.getByLabelText(slideLabel(0)).props.accessibilityState).toEqual({
      selected: false,
    });
    expect(view.getByLabelText(slideLabel(1)).props.accessibilityState).toEqual({ selected: true });
    const onCouponPress = jest.fn();
    const handled = renderWithStore(
      <HomeHero {...base} coupons={[coupon]} onCouponPress={onCouponPress} />,
    );
    fireEvent.press(handled.getByLabelText(coupon.title));
    expect(onCouponPress).toHaveBeenCalledTimes(1);
  });

  it('shows the coupon title when the banner fails to load', () => {
    const view = renderWithStore(<HomeHero {...base} coupons={[coupon]} />);
    expect(view.queryByText(coupon.title)).toBeNull();
    fireEvent(view.UNSAFE_getByType(Image), 'error');
    expect(view.getByText(coupon.title)).toBeTruthy();
  });

  it('shows the coupon title when the banner url is empty', () => {
    const view = renderWithStore(
      <HomeHero
        {...base}
        coupons={[{ ...coupon, banner: { contentType: 'image/jpeg', url: '' } }]}
      />,
    );
    expect(view.getByText(coupon.title)).toBeTruthy();
    expect(view.getByText(coupon.code)).toBeTruthy();
    expect(view.queryByText(homeAll)).toBeNull();
  });
});
