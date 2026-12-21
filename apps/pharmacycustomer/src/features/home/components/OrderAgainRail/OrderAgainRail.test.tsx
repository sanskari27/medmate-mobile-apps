import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import {
  orderAgainAccent,
  orderAgainMyOrders,
  orderAgainQtyLabel,
  orderAgainReorder,
  orderAgainReorderHint,
  orderAgainTitle,
  searchAdd,
  searchAddLabel,
} from '../../utils/copy';
import type { OrderAgainItem } from '../../utils/order-again';
import { openProductLabel } from '../../utils/product';
import { OrderAgainRail } from './OrderAgainRail';

const moov: OrderAgainItem = {
  productId: 'moov',
  name: 'Moov Cool Therapy Gel',
  image: 'https://cdn.example/moov.png',
  unitPrice: '38.00',
  qty: 1,
};

const dolo: OrderAgainItem = {
  productId: 'dolo',
  name: 'Dolo 650',
  image: null,
  unitPrice: '30.00',
  qty: 2,
};

describe('OrderAgainRail', () => {
  it('renders nothing when the preview is empty', () => {
    const view = renderWithStore(
      <OrderAgainRail
        items={[]}
        preview={[]}
        basket={{}}
        onMyOrders={jest.fn()}
        onReorder={jest.fn()}
        onOpen={jest.fn()}
        onQty={jest.fn()}
      />,
    );
    expect(view.queryByText(orderAgainAccent)).toBeNull();
  });

  it('shows preview rows, opens orders, adds a line, and reorders', () => {
    const onMyOrders = jest.fn();
    const onReorder = jest.fn();
    const onOpen = jest.fn();
    const onQty = jest.fn();
    const items = [moov, dolo, { ...moov, productId: 'crocin', name: 'Crocin', qty: 5 }];
    const view = renderWithStore(
      <OrderAgainRail
        items={items}
        preview={[moov, dolo]}
        basket={{ dolo: 1 }}
        onMyOrders={onMyOrders}
        onReorder={onReorder}
        onOpen={onOpen}
        onQty={onQty}
      />,
    );
    expect(view.getByText(orderAgainAccent)).toBeTruthy();
    expect(view.getByText(moov.name)).toBeTruthy();
    expect(view.getByText(dolo.name)).toBeTruthy();
    expect(view.getByText(orderAgainQtyLabel(1))).toBeTruthy();
    expect(view.getByText(orderAgainQtyLabel(2))).toBeTruthy();
    expect(view.getByText('₹38')).toBeTruthy();
    expect(view.getByText(searchAdd)).toBeTruthy();

    fireEvent.press(view.getByLabelText(`${orderAgainMyOrders}. ${orderAgainTitle}`));
    expect(onMyOrders).toHaveBeenCalledTimes(1);

    fireEvent.press(view.getByLabelText(openProductLabel(moov.name)));
    expect(onOpen).toHaveBeenCalledWith(moov.productId);
    fireEvent.press(view.getByLabelText(openProductLabel(dolo.name)));
    expect(onOpen).toHaveBeenCalledWith(dolo.productId);

    fireEvent.press(view.getByLabelText(searchAddLabel(moov.name)));
    expect(onQty).toHaveBeenCalledWith(moov.productId, 1);

    fireEvent.press(view.getByLabelText(`${orderAgainReorder}. ${orderAgainReorderHint(8)}`));
    expect(onReorder).toHaveBeenCalledTimes(1);
  });
});
