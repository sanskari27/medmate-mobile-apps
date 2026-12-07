import { renderWithStore } from '../../../../../test/render';
import { orderDeliveryPinBody, orderDeliveryPinTitle } from '../../utils/copy';
import { DeliveryPinCard, deliveryPin } from './DeliveryPinCard';

describe('DeliveryPinCard', () => {
  it('shows a four-digit delivery pin', () => {
    expect(deliveryPin('4821')).toBe('4821');
    const view = renderWithStore(<DeliveryPinCard code="4821" />);
    expect(view.getByLabelText(`${orderDeliveryPinTitle} 4 8 2 1`)).toBeTruthy();
    expect(view.getByText(orderDeliveryPinTitle)).toBeTruthy();
    expect(view.getByText(orderDeliveryPinBody)).toBeTruthy();
    expect(view.getByText('4')).toBeTruthy();
    expect(view.getByText('8')).toBeTruthy();
    expect(view.getByText('2')).toBeTruthy();
    expect(view.getByText('1')).toBeTruthy();
  });

  it('hides a missing or malformed code', () => {
    expect(deliveryPin(null)).toBeNull();
    expect(deliveryPin(undefined)).toBeNull();
    expect(deliveryPin('')).toBeNull();
    expect(deliveryPin('482')).toBeNull();
    expect(deliveryPin('48215')).toBeNull();
    expect(deliveryPin('48a1')).toBeNull();
    const view = renderWithStore(<DeliveryPinCard code="48a1" />);
    expect(view.queryByText(orderDeliveryPinTitle)).toBeNull();
    expect(
      renderWithStore(<DeliveryPinCard code={null} />).queryByText(orderDeliveryPinTitle),
    ).toBeNull();
  });
});
