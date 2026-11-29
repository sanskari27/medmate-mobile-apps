import type { ReactElement } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { addressFixture } from '../../../../../test/address-fixture';
import {
  cartChangeAddress,
  cartNoAddress,
  cartRiderNote,
  cartRiderNoteSet,
} from '../../utils/copy';
import { CartDeliverCard } from './CartDeliverCard';

function wrap(node: ReactElement) {
  return render(<SafeAreaProvider>{node}</SafeAreaProvider>);
}

describe('CartDeliverCard', () => {
  it('renders address, receiver, and rider note', () => {
    const onChange = jest.fn();
    const onNote = jest.fn();
    const address = addressFixture({
      selected: true,
      riderNote: 'Gate 2',
      label: 'work',
    });
    const view = wrap(<CartDeliverCard address={address} onChange={onChange} onNote={onNote} />);

    expect(view.getByText('2')).toBeTruthy();
    expect(view.getByText('Work')).toBeTruthy();
    expect(
      view.getByText('Flat 302, Sri Sai Residency, 7th Cross, Jayanagar 4th Block · 560011'),
    ).toBeTruthy();
    expect(view.getByText(/Priya Sharma/)).toBeTruthy();
    expect(view.getByText(/\+91 98450 12345/)).toBeTruthy();
    expect(view.getByText('Gate 2')).toBeTruthy();

    fireEvent.press(view.getByLabelText(cartChangeAddress));
    fireEvent.press(view.getByLabelText(cartRiderNoteSet));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onNote).toHaveBeenCalledTimes(1);
  });

  it('shows empty address and default rider prompt', () => {
    const onChange = jest.fn();
    const onNote = jest.fn();
    const empty = wrap(<CartDeliverCard address={null} onChange={onChange} onNote={onNote} />);
    expect(empty.getByText(cartNoAddress)).toBeTruthy();

    const home = wrap(
      <CartDeliverCard
        address={addressFixture({ selected: true, riderNote: null, label: 'home' })}
        onChange={onChange}
        onNote={onNote}
      />,
    );
    expect(home.getByText('Home')).toBeTruthy();
    fireEvent.press(home.getByLabelText(cartRiderNote));
    expect(onNote).toHaveBeenCalled();

    const other = wrap(
      <CartDeliverCard
        address={addressFixture({ selected: true, riderNote: '  ', label: 'other', pincode: '' })}
        onChange={onChange}
        onNote={onNote}
      />,
    );
    expect(other.getByText('Other')).toBeTruthy();
    expect(
      other.getByText('Flat 302, Sri Sai Residency, 7th Cross, Jayanagar 4th Block'),
    ).toBeTruthy();
  });
});
