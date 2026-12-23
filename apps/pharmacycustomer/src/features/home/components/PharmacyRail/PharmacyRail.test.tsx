import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import { pharmacyInitials, type NearbyPharmacy } from '../../types/home';
import {
  deliveryFeeLabel,
  deliveryMinutes,
  deliveryTimeLabel,
  distanceLabel,
  fastestLabel,
  pharmaciesAccent,
  pharmaciesEmpty,
  pharmaciesTitle,
  pharmacyFallback,
  seeAllPharmacies,
} from '../../utils/copy';
import { PharmacyRail } from './PharmacyRail';

const apollo: NearbyPharmacy = {
  pharmacyId: 'pharmacy-1',
  name: 'Apollo',
  address: '12 MG Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
  latitude: 12.97,
  longitude: 77.59,
  distanceKm: 1.2,
  acceptOnlineOrders: true,
  licenceNumber: 'KA-BLR-20B-12345',
  pharmacistName: 'Asha Rao',
  openingHours: [],
  closed: false,
  closesOn: '21:00',
  deliveryCharge: { amount: '0.00', distanceKm: 1.2 },
  image: null,
  banner: null,
  openAllHours: false,
  opensAt: null,
};

const unnamed: NearbyPharmacy = {
  ...apollo,
  pharmacyId: 'pharmacy-2',
  name: null,
  address: null,
  city: null,
  acceptOnlineOrders: false,
  distanceKm: 0,
};

describe('PharmacyRail', () => {
  it('shows an empty line when no pharmacy accepts online orders', () => {
    const onSeeAll = jest.fn();
    const view = renderWithStore(
      <PharmacyRail pharmacies={[]} onSeeAll={onSeeAll} onOpen={() => undefined} />,
    );
    expect(view.getByText(pharmaciesTitle)).toBeTruthy();
    expect(view.getByText(pharmaciesAccent)).toBeTruthy();
    expect(view.getByText(pharmaciesEmpty)).toBeTruthy();
    fireEvent.press(view.getByLabelText(seeAllPharmacies));
    expect(onSeeAll).toHaveBeenCalledTimes(1);

    const hidden = renderWithStore(
      <PharmacyRail pharmacies={[unnamed]} onSeeAll={onSeeAll} onOpen={() => undefined} />,
    );
    expect(hidden.getByText(pharmaciesEmpty)).toBeTruthy();
    expect(hidden.queryByLabelText(pharmacyFallback)).toBeNull();
  });

  it('labels a closed pharmacy and marks the closest open one fastest', () => {
    const shut = { ...apollo, name: 'Shut', pharmacyId: 'shut', distanceKm: 0.2, closed: true };
    const view = renderWithStore(
      <PharmacyRail
        pharmacies={[shut, apollo]}
        onSeeAll={() => undefined}
        onOpen={() => undefined}
      />,
    );
    expect(view.getByText('Closed')).toBeTruthy();
    expect(view.queryByText(deliveryTimeLabel(0.2))).toBeNull();
    expect(view.getByText(deliveryTimeLabel(1.2))).toBeTruthy();
    expect(view.getAllByText(`· ${fastestLabel}`)).toHaveLength(1);

    const allShut = renderWithStore(
      <PharmacyRail
        pharmacies={[shut, { ...apollo, closed: true }]}
        onSeeAll={() => undefined}
        onOpen={() => undefined}
      />,
    );
    expect(allShut.queryByText(`· ${fastestLabel}`)).toBeNull();
  });

  it('shows online pharmacies with place, time, and the closest marked fastest', () => {
    const nearer: NearbyPharmacy = {
      ...apollo,
      pharmacyId: 'pharmacy-3',
      name: 'HealthFirst Chemist',
      address: null,
      city: 'BTM Layout',
      distanceKm: 0.8,
    };
    const blank: NearbyPharmacy = {
      ...apollo,
      pharmacyId: 'pharmacy-4',
      name: '   ',
      address: null,
      city: 'Jayanagar',
      distanceKm: 2.1,
    };
    const missingName: NearbyPharmacy = {
      ...apollo,
      pharmacyId: 'pharmacy-5',
      name: null,
      address: '',
      city: 'Koramangala',
      distanceKm: 3.2,
      deliveryCharge: { amount: '20.00', distanceKm: 3.2 },
    };
    const tied: NearbyPharmacy = {
      ...apollo,
      pharmacyId: 'pharmacy-6',
      name: 'sri sai',
      address: '',
      city: '',
      distanceKm: 0.8,
    };
    const onOpen = jest.fn();
    const view = renderWithStore(
      <PharmacyRail
        pharmacies={[unnamed, apollo, nearer, blank, missingName, tied]}
        onSeeAll={() => undefined}
        onOpen={onOpen}
      />,
    );

    fireEvent.press(view.getByLabelText('HealthFirst Chemist'));
    fireEvent.press(view.getByLabelText('Apollo'));
    fireEvent.press(view.getAllByLabelText(pharmacyFallback)[0]);
    fireEvent.press(view.getByLabelText('sri sai'));
    expect(onOpen.mock.calls.map((call) => call[0])).toEqual([
      'pharmacy-3',
      'pharmacy-1',
      'pharmacy-4',
      'pharmacy-6',
    ]);

    expect(view.getByText('HF')).toBeTruthy();
    expect(view.getByText('AP')).toBeTruthy();
    expect(view.getAllByText('PH')).toHaveLength(2);
    expect(view.getByText('SS')).toBeTruthy();
    expect(view.getByText(`BTM Layout · ${distanceLabel(0.8)}`)).toBeTruthy();
    expect(view.getByText(`12 MG Road · ${distanceLabel(1.2)}`)).toBeTruthy();
    expect(view.getByText(`Jayanagar · ${distanceLabel(2.1)}`)).toBeTruthy();
    expect(view.getByText(`Koramangala · ${distanceLabel(3.2)}`)).toBeTruthy();
    expect(view.getByText(distanceLabel(0.8))).toBeTruthy();
    expect(view.getAllByText(deliveryTimeLabel(0.8)).length).toBeGreaterThan(0);
    expect(view.getByText(deliveryTimeLabel(1.2))).toBeTruthy();
    expect(view.getByText(deliveryTimeLabel(2.1))).toBeTruthy();
    expect(view.getByText(deliveryTimeLabel(3.2))).toBeTruthy();
    expect(view.getAllByText(`· ${fastestLabel}`)).toHaveLength(1);
    expect(view.getAllByText(deliveryFeeLabel('0.00')).length).toBeGreaterThan(0);
    expect(view.getByText(deliveryFeeLabel('20.00'))).toBeTruthy();
    expect(view.queryByText('Accepts online orders')).toBeNull();
    expect(view.queryByText('In-store only')).toBeNull();
  });

  it('hides the delivery fee when nearby did not send one', () => {
    const view = renderWithStore(
      <PharmacyRail
        pharmacies={[{ ...apollo, deliveryCharge: null }]}
        onSeeAll={() => undefined}
        onOpen={() => undefined}
      />,
    );
    expect(view.queryByText(deliveryFeeLabel('0.00'))).toBeNull();
  });
});

describe('pharmacy delivery copy', () => {
  it('counts a partial kilometre and keeps a 15 minute minimum', () => {
    expect(deliveryMinutes(0)).toBe(15);
    expect(deliveryMinutes(0.8)).toBe(15);
    expect(deliveryMinutes(1)).toBe(15);
    expect(deliveryMinutes(1.2)).toBe(20);
    expect(deliveryMinutes(2.6)).toBe(25);
    expect(deliveryTimeLabel(1.2)).toBe('● 20 min');
    expect(distanceLabel(1.2)).toBe('1.2 km');
    expect(distanceLabel(0)).toBe('0 km');
    expect(distanceLabel(1.25)).toBe('1.3 km');
  });

  it('builds initials from a name', () => {
    expect(pharmacyInitials('')).toBe('');
    expect(pharmacyInitials('HealthFirst Chemist')).toBe('HF');
    expect(pharmacyInitials('Sri Sai')).toBe('SS');
    expect(pharmacyInitials('sri sai')).toBe('SS');
    expect(pharmacyInitials('Apollo')).toBe('AP');
  });
});
