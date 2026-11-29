import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { CartLine } from '../../types/cart-detail';
import { cartAddItems, cartMedicines } from '../../utils/copy';
import { CartMedicinesCard } from './CartMedicinesCard';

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

describe('CartMedicinesCard', () => {
  it('renders step header, lines, and add action', () => {
    const onAdd = jest.fn();
    const onQty = jest.fn();
    const view = wrap(
      <CartMedicinesCard
        lines={[line(), line({ productId: 'P2', name: 'Telma-H', requiresPrescription: true })]}
        unfulfillable={[]}
        disabled={false}
        onAdd={onAdd}
        onQty={onQty}
      />,
    );

    expect(view.getByText('1')).toBeTruthy();
    expect(view.getByText(cartMedicines.split(' ')[1]!)).toBeTruthy();
    expect(view.getByText('Moov Cool Therapy Gel')).toBeTruthy();
    expect(view.getByText('Telma-H')).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartAddItems));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('shows unfulfillable callout and qty changes', () => {
    const onQty = jest.fn();
    const view = wrap(
      <CartMedicinesCard
        lines={[line()]}
        unfulfillable={['Rare drug']}
        disabled={false}
        onAdd={() => undefined}
        onQty={onQty}
      />,
    );

    expect(view.getByText(/Rare drug/)).toBeTruthy();
    fireEvent.press(view.getByLabelText('+'));
    expect(onQty).toHaveBeenCalledWith('P1', 3);
  });
});
