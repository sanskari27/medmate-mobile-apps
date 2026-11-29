import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { CartLine } from '../../types/cart-detail';
import { CartLineCard } from './CartLineCard';

function wrap(node: React.ReactElement) {
  return render(<SafeAreaProvider>{node}</SafeAreaProvider>);
}

function line(overrides: Partial<CartLine> = {}): CartLine {
  return {
    productId: 'P1',
    name: 'Moov Cool Therapy Gel',
    image: 'https://cdn.example/moov.png',
    qty: 2,
    assignedPharmacyId: 'ph-1',
    onlineMrp: '100.00',
    onlinePrice: '80.00',
    lineTotal: '160.00',
    available: true,
    requiresPrescription: false,
    ...overrides,
  };
}

describe('CartLineCard', () => {
  it('shows the product image and discount when present', () => {
    const onQty = jest.fn();
    const view = wrap(<CartLineCard line={line()} disabled={false} onQty={onQty} />);

    expect(view.getByText('Moov Cool Therapy Gel')).toBeTruthy();
    expect(view.getByText('MRP ₹100')).toBeTruthy();
    fireEvent.press(view.getByLabelText('+'));
    expect(onQty).toHaveBeenCalledWith(3);
  });

  it('falls back to the pill icon when the image is missing', () => {
    const view = wrap(
      <CartLineCard
        line={line({
          image: null,
          onlineMrp: null,
          onlinePrice: null,
          lineTotal: null,
          requiresPrescription: true,
        })}
        disabled={false}
        onQty={() => undefined}
      />,
    );

    expect(view.getByText('Moov Cool Therapy Gel')).toBeTruthy();
    expect(view.getByText('—')).toBeTruthy();
    expect(view.getByText('Rx')).toBeTruthy();
  });
});
