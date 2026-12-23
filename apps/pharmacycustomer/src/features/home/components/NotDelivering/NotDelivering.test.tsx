import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import {
  notDeliveringAction,
  notDeliveringNote,
  notDeliveringTitle,
  pausedNote,
  pausedTitle,
} from '../../utils/copy';
import { NotDelivering } from './NotDelivering';

describe('NotDelivering', () => {
  it('explains the address is not covered and offers another one', () => {
    const onChangeAddress = jest.fn();
    const view = renderWithStore(
      <NotDelivering paused={false} onChangeAddress={onChangeAddress} />,
    );
    expect(view.getByRole('header', { name: notDeliveringTitle })).toBeTruthy();
    expect(view.getByText(notDeliveringNote)).toBeTruthy();
    fireEvent.press(view.getByLabelText(notDeliveringAction));
    expect(onChangeAddress).toHaveBeenCalledTimes(1);
  });

  it('says nearby pharmacies are not taking orders when they are paused', () => {
    const view = renderWithStore(<NotDelivering paused onChangeAddress={() => undefined} />);
    expect(view.getByRole('header', { name: pausedTitle })).toBeTruthy();
    expect(view.getByText(pausedNote)).toBeTruthy();
    expect(view.queryByText(notDeliveringTitle)).toBeNull();
  });
});
