import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../test/render';
import { Chip } from './Chip';

describe('Chip', () => {
  it('says whether it is selected, on a page and on the header', () => {
    const onPress = jest.fn();
    const view = renderWithStore(
      <>
        <Chip label="Price" selected onPress={onPress} />
        <Chip label="Name" selected={false} onPress={onPress} />
        <Chip label="All" selected onBrand onPress={onPress} />
        <Chip label="Deals" selected={false} onBrand onPress={onPress} />
      </>,
    );
    expect(view.getByLabelText('Price').props.accessibilityState).toEqual({ selected: true });
    expect(view.getByLabelText('Name').props.accessibilityState).toEqual({ selected: false });
    expect(view.getByLabelText('All').props.accessibilityState).toEqual({ selected: true });
    expect(view.getByLabelText('Deals').props.accessibilityState).toEqual({ selected: false });
    fireEvent.press(view.getByLabelText('Name'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('can speak a longer label and show an icon', () => {
    const view = renderWithStore(
      <Chip label="Pain" spoken="Browse Pain" icon="search" onPress={jest.fn()} />,
    );
    expect(view.getByText('Pain')).toBeTruthy();
    expect(view.getByLabelText('Browse Pain')).toBeTruthy();
  });
});
