import { fireEvent, waitFor } from '@testing-library/react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialAddressState } from '../../../address/store/address.slice';
import { initialHomeState } from '../../store/home.slice';
import type { CartSnapshot } from '../../types/cart';
import type { StoreCoupon } from '../../types/shelf';
import { accountBack } from '../../../profile/utils/copy';
import {
  offersAddressTitle,
  offersApply,
  offersApplyLabel,
  offersAppliedLabel,
  offersBalanceBlank,
  offersBest,
  offersCheckout,
  offersCodeLabel,
  offersEmptyTitle,
  offersFailed,
  offersForYou,
  offersInviteTitle,
  offersLoading,
  offersRefer,
  offersSaveAccent,
  offersTermsLabel,
  tryAgain,
} from '../../utils/copy';
import { OffersScreen } from './OffersScreen';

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

function withAddress() {
  return {
    ...signedInState(),
    address: {
      ...initialAddressState,
      status: 'ready' as const,
      items: [addressFixture({ selected: true })],
    },
    home: { ...initialHomeState, balance: 15 },
  };
}

describe('OffersScreen', () => {
  it('loads coupons, applies a code, and opens refer or checkout', async () => {
    const onBack = jest.fn();
    const onRefer = jest.fn();
    const onCheckout = jest.fn();
    const applyCoupon = jest.fn(async () => ({
      lineCount: 1,
      couponCode: 'MEDMATE25',
      couponProblem: null,
    }));
    const view = renderWithStore(
      <OffersScreen onBack={onBack} onRefer={onRefer} onCheckout={onCheckout} />,
      {
        homeApi: idleHomeApi({
          readCart: jest.fn(async () => ({ lineCount: 1, couponCode: null, couponProblem: null })),
          listNearby: jest.fn(async () => [
            {
              pharmacyId: 'pharmacy-1',
              name: 'Apollo',
              address: null,
              city: null,
              state: null,
              pincode: null,
              latitude: 12.9,
              longitude: 77.6,
              distanceKm: 1,
              acceptOnlineOrders: true,
              licenceNumber: null,
              pharmacistName: null,
              openingHours: [],
              closed: false,
              closesOn: null,
              deliveryCharge: { amount: '0.00', distanceKm: 1 },
              image: null,
              banner: null,
              openAllHours: true,
              opensAt: null,
            },
          ]),
          storeCoupons: jest.fn(async () => [percent, flat]),
          applyCoupon,
          readWallet: jest.fn(async () => ({
            balance: 15,
            referralCode: 'ABCD2345',
            referrerCode: null,
          })),
        }),
        preloadedState: withAddress(),
      },
    );

    expect(view.getByLabelText(offersLoading)).toBeTruthy();
    expect(await view.findByText(offersSaveAccent)).toBeTruthy();
    expect(view.getByText(offersForYou)).toBeTruthy();
    expect(view.getByText(offersBest)).toBeTruthy();
    fireEvent.press(view.getByLabelText(offersTermsLabel(percent.code)));
    fireEvent.press(view.getByLabelText(offersApplyLabel(percent.code)));
    await waitFor(() => expect(applyCoupon).toHaveBeenCalledWith('access', 'MEDMATE25'));
    expect(await view.findByLabelText(offersAppliedLabel(percent.code))).toBeTruthy();

    fireEvent.changeText(view.getByLabelText(offersCodeLabel), 'flat50');
    fireEvent.press(view.getByLabelText(offersApply));
    await waitFor(() => expect(applyCoupon).toHaveBeenCalledWith('access', 'FLAT50'));

    fireEvent.press(view.getByLabelText(offersRefer));
    fireEvent.press(view.getByLabelText(offersCheckout));
    fireEvent.press(view.getByLabelText(offersInviteTitle));
    expect(onRefer).toHaveBeenCalled();
    expect(onCheckout).toHaveBeenCalled();
    fireEvent.press(view.getByLabelText(accountBack));
    expect(onBack).toHaveBeenCalled();
  });

  it('handles apply failures, a blank wallet, and unmount during load', async () => {
    let release: (value: CartSnapshot) => void = () => undefined;
    const readCart = jest.fn(
      () =>
        new Promise<CartSnapshot>((resolve) => {
          release = resolve;
        }),
    );
    const pending = renderWithStore(
      <OffersScreen onBack={jest.fn()} onRefer={jest.fn()} onCheckout={jest.fn()} />,
      {
        homeApi: idleHomeApi({ readCart }),
        preloadedState: withAddress(),
      },
    );
    expect(pending.getByLabelText(offersLoading)).toBeTruthy();
    pending.unmount();
    release({ lineCount: 0, couponCode: null, couponProblem: null });

    const applyCoupon = jest.fn(async () => {
      throw new Error('bad code');
    });
    const view = renderWithStore(
      <OffersScreen onBack={jest.fn()} onRefer={jest.fn()} onCheckout={jest.fn()} />,
      {
        homeApi: idleHomeApi({
          readCart: jest.fn(async () => ({
            lineCount: 0,
            couponCode: null,
            couponProblem: 'Try another code',
          })),
          listNearby: jest.fn(async () => []),
          applyCoupon,
          readWallet: jest.fn(async () => {
            throw new Error('wallet');
          }),
        }),
        preloadedState: {
          ...withAddress(),
          home: { ...initialHomeState, balance: null },
        },
      },
    );
    expect(await view.findByText(offersEmptyTitle)).toBeTruthy();
    expect(view.getByText(offersBalanceBlank)).toBeTruthy();
    expect(view.getByText('Try another code')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(offersCodeLabel), 'NOPE');
    fireEvent.press(view.getByLabelText(offersApply));
    await waitFor(() => expect(view.getByText('bad code')).toBeTruthy());
  });

  it('shows empty, address-needed, and failed states', async () => {
    const empty = renderWithStore(
      <OffersScreen onBack={jest.fn()} onRefer={jest.fn()} onCheckout={jest.fn()} />,
      {
        homeApi: idleHomeApi({
          readCart: jest.fn(async () => ({ lineCount: 0, couponCode: null, couponProblem: null })),
          listNearby: jest.fn(async () => []),
        }),
        preloadedState: withAddress(),
      },
    );
    expect(await empty.findByText(offersEmptyTitle)).toBeTruthy();

    const noAddress = renderWithStore(
      <OffersScreen onBack={jest.fn()} onRefer={jest.fn()} onCheckout={jest.fn()} />,
      {
        homeApi: idleHomeApi({
          readCart: jest.fn(async () => ({ lineCount: 0, couponCode: null, couponProblem: null })),
        }),
        preloadedState: signedInState(),
      },
    );
    expect(await noAddress.findByText(offersAddressTitle)).toBeTruthy();

    const failing = renderWithStore(
      <OffersScreen onBack={jest.fn()} onRefer={jest.fn()} onCheckout={jest.fn()} />,
      {
        homeApi: idleHomeApi({
          readCart: jest.fn(async () => {
            throw new Error('down');
          }),
        }),
        preloadedState: withAddress(),
      },
    );
    expect(await failing.findByText('down')).toBeTruthy();
    fireEvent.press(failing.getByLabelText(tryAgain));
    await waitFor(() => expect(failing.homeApi.readCart).toHaveBeenCalledTimes(2));
    expect(offersFailed).toBeTruthy();
  });
});
