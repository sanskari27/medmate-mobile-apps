import { fireEvent } from '@testing-library/react-native';
import { Text } from '@medmate/base-components';

import { renderWithStore } from '../../../../../test/render';
import { CartSection } from './CartSection';

describe('CartSection', () => {
  it('splits a titled section and runs the optional action', () => {
    const onAction = jest.fn();
    const view = renderWithStore(
      <>
        <CartSection title="Medicines" icon="pill" action="Edit" onAction={onAction}>
          <Text>body</Text>
        </CartSection>
        <CartSection title="Bill" icon="bag">
          <Text>total</Text>
        </CartSection>
      </>,
    );
    expect(view.getByText('Medicines')).toBeTruthy();
    expect(view.getByText('Bill')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Edit'));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
