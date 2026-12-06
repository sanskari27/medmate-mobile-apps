import { render } from '@testing-library/react-native';

import { SlideToConfirm } from './SlideToConfirm';

describe('SlideToConfirm', () => {
  it('starts ready when nothing is holding it', () => {
    const view = render(<SlideToConfirm label="Order picked" onConfirm={() => undefined} />);
    const slider = view.getByLabelText('Order picked');
    expect(slider.props.accessibilityState).toEqual({ disabled: false });
    expect(slider.props.onStartShouldSetResponder()).toBe(true);
  });
});
