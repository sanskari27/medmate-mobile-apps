import { fireEvent, render } from '@testing-library/react-native';

import { searchAddLabel } from '../../utils/copy';
import { CartQtyControl } from './CartQtyControl';

describe('CartQtyControl', () => {
  it('adds from zero and steps quantity inside the add frame', () => {
    const onChange = jest.fn();
    const frame = { width: 96 };
    const idle = render(<CartQtyControl name="Moov" qty={0} style={frame} onChange={onChange} />);
    fireEvent.press(idle.getByLabelText(searchAddLabel('Moov')));
    expect(onChange).toHaveBeenCalledWith(1);

    const active = render(<CartQtyControl name="Moov" qty={2} style={frame} onChange={onChange} />);
    expect(active.getByText('2')).toBeTruthy();
    expect(active.toJSON()).toMatchObject({ props: { style: expect.arrayContaining([frame]) } });
    fireEvent.press(active.getByLabelText('+'));
    expect(onChange).toHaveBeenCalledWith(3);
    fireEvent.press(active.getByLabelText('-'));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('disables add and the stepper', () => {
    const onChange = jest.fn();
    const idle = render(<CartQtyControl name="Moov" qty={0} disabled onChange={onChange} />);
    expect(idle.getByLabelText(searchAddLabel('Moov'))).toHaveProp('accessibilityState', {
      disabled: true,
    });
    fireEvent.press(idle.getByLabelText(searchAddLabel('Moov')));
    expect(onChange).not.toHaveBeenCalled();

    const active = render(<CartQtyControl name="Moov" qty={1} disabled onChange={onChange} />);
    expect(active.getByLabelText('+')).toHaveProp('accessibilityState', { disabled: true });
    expect(active.getByLabelText('-')).toHaveProp('accessibilityState', { disabled: true });
  });
});
