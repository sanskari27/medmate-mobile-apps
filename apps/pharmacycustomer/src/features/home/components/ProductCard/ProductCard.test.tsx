import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import type { ProductFacts } from '../../types/product-facts';
import { offLabel, rupeeAmount, searchAddLabel, searchRxMark } from '../../utils/copy';
import { openProductLabel, openProductPhotoLabel } from '../../utils/product';
import { ProductCard } from './ProductCard';
import { ProductRow } from './ProductRow';

const plain: ProductFacts = {
  name: 'Moov',
  detail: null,
  image: null,
  price: 100,
  marked: null,
  off: null,
  rxRequired: false,
};
const priced: ProductFacts = {
  ...plain,
  detail: 'Tube of 50 g',
  image: 'https://cdn.example/moov.png',
  price: 80,
  marked: 100,
  off: 20,
  rxRequired: true,
};

describe('ProductCard', () => {
  it('shows a plain product, opens it, and adds it', () => {
    const onOpen = jest.fn();
    const onQty = jest.fn();
    const view = renderWithStore(
      <ProductCard product={plain} width={180} qty={0} onOpen={onOpen} onQty={onQty} />,
    );
    expect(view.getByText(rupeeAmount(100))).toBeTruthy();
    expect(view.queryByText(/OFF/)).toBeNull();
    fireEvent.press(view.getByLabelText(openProductLabel('Moov')));
    expect(onOpen).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByLabelText(searchAddLabel('Moov')));
    expect(onQty).toHaveBeenCalledWith(1);
  });

  it('shows the detail, the discount, the struck MRP, and the counter', () => {
    const onQty = jest.fn();
    const view = renderWithStore(
      <ProductCard product={priced} width={180} qty={2} onOpen={jest.fn()} onQty={onQty} />,
    );
    expect(view.getByText('Tube of 50 g')).toBeTruthy();
    expect(view.getByText(offLabel(20))).toBeTruthy();
    expect(view.getByText(rupeeAmount(80))).toBeTruthy();
    expect(view.getByText(rupeeAmount(100))).toBeTruthy();
    fireEvent.press(view.getByLabelText('+'));
    expect(onQty).toHaveBeenCalledWith(3);
  });
});

describe('ProductRow', () => {
  it('opens from the words and the photo, and marks a prescription medicine', () => {
    const onOpen = jest.fn();
    const onQty = jest.fn();
    const view = renderWithStore(
      <ProductRow product={priced} qty={0} onOpen={onOpen} onQty={onQty} />,
    );
    expect(view.getByText(searchRxMark)).toBeTruthy();
    expect(view.getByText('Tube of 50 g')).toBeTruthy();
    fireEvent.press(view.getByLabelText(openProductLabel('Moov')));
    fireEvent.press(view.getByLabelText(openProductPhotoLabel('Moov')));
    expect(onOpen).toHaveBeenCalledTimes(2);
    fireEvent.press(view.getByLabelText(searchAddLabel('Moov')));
    expect(onQty).toHaveBeenCalledWith(1);
  });

  it('leaves out what a product does not have', () => {
    const view = renderWithStore(
      <ProductRow product={plain} qty={0} onOpen={jest.fn()} onQty={jest.fn()} />,
    );
    expect(view.queryByText(searchRxMark)).toBeNull();
    expect(view.queryByText(/OFF/)).toBeNull();
  });
});
