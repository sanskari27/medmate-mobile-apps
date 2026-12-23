import { fireEvent } from '@testing-library/react-native';

import { renderWithStore, signedInState } from '../../../../../test/render';
import type { CartLine } from '../../types/cart-detail';
import { emptyCartDetail } from '../../utils/cart-detail';
import { cartBarView } from '../../utils/copy';
import { CartBar } from './CartBar';

function withCart(qty: number, merchandise: string) {
  const state = signedInState();
  const lines = qty === 0 ? [] : [{ productId: 'moov', qty } as CartLine];
  const totals = { ...emptyCartDetail.totals, merchandise };
  return { ...state, home: { ...state.home, cart: { ...emptyCartDetail, lines, totals } } };
}

describe('CartBar', () => {
  it('is hidden while the cart is empty', () => {
    const view = renderWithStore(<CartBar onOpen={jest.fn()} />, {
      preloadedState: withCart(0, '0.00'),
    });
    expect(view.queryByText(cartBarView)).toBeNull();
  });

  it('shows the count and the total, and opens the cart', () => {
    const onOpen = jest.fn();
    const view = renderWithStore(<CartBar onOpen={onOpen} inset={24} />, {
      preloadedState: withCart(3, '120.50'),
    });
    fireEvent.press(view.getByLabelText('View cart, 3 items, ₹120.50'));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('leaves the price out when no pharmacy nearby has the item', () => {
    const view = renderWithStore(<CartBar onOpen={jest.fn()} />, {
      preloadedState: withCart(1, '0.00'),
    });
    expect(view.getByLabelText('View cart, 1 item')).toBeTruthy();
    expect(view.queryByText('₹0')).toBeNull();
  });
});
