import { fireEvent, render } from '@testing-library/react-native';

import type { ActiveRide } from '../../api/orders.api';
import {
  activeOrderAssigned,
  activeOrderAtCustomer,
  activeOrderOnTheWay,
  activeOrderPharmacy,
  activeOrderTitle,
  rideOfferDrop,
} from '../../utils/copy';
import { ActiveOrderCard, activeOrderLabel, activeOrderStyle } from './ActiveOrderCard';

const ride: ActiveRide = {
  orderId: 'order-1',
  status: 'RIDER_ASSIGNED',
  pharmacyName: 'CityCare Chemists',
  dropArea: 'HSR',
};

describe('ActiveOrderCard', () => {
  it('opens the assigned order and shows the drop', () => {
    expect(activeOrderStyle({ pressed: false })).toEqual(expect.arrayContaining([{ opacity: 1 }]));
    expect(activeOrderStyle({ pressed: true })).toEqual(
      expect.arrayContaining([{ opacity: 0.72 }]),
    );
    const onPress = jest.fn();
    const view = render(<ActiveOrderCard ride={ride} onPress={onPress} />);
    const card = view.getByLabelText(activeOrderLabel('CityCare Chemists'));
    expect(view.getByText(activeOrderTitle)).toBeTruthy();
    expect(view.getByText(activeOrderAssigned)).toBeTruthy();
    expect(view.getByText(rideOfferDrop('HSR'))).toBeTruthy();
    fireEvent.press(card);
    expect(onPress).toHaveBeenCalledWith('order-1');
  });

  it('names a delivery that is already on the way when the pharmacy and drop are missing', () => {
    const view = render(
      <ActiveOrderCard
        ride={{ orderId: 'order-2', status: 'RIDER_ON_THE_WAY', pharmacyName: '', dropArea: '' }}
        onPress={() => undefined}
      />,
    );
    expect(view.getByLabelText(activeOrderLabel(activeOrderPharmacy))).toBeTruthy();
    expect(view.getByText(activeOrderOnTheWay)).toBeTruthy();
    const arrived = render(
      <ActiveOrderCard
        ride={{
          orderId: 'order-3',
          status: 'RIDER_ARRIVED_CUSTOMER',
          pharmacyName: 'CityCare Chemists',
          dropArea: 'HSR',
        }}
        onPress={() => undefined}
      />,
    );
    expect(arrived.getByText(activeOrderAtCustomer)).toBeTruthy();
    expect(view.queryByText(rideOfferDrop(''))).toBeNull();
    fireEvent.press(view.getByLabelText(activeOrderLabel(activeOrderPharmacy)));
  });
});
