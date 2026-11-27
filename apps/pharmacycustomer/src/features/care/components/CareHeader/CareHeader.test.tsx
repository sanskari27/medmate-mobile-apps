import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import { careBack } from '../../utils/copy';
import { CareHeader } from './CareHeader';

describe('CareHeader', () => {
  it('goes back and can show a subtitle', () => {
    const onBack = jest.fn();
    const view = renderWithStore(<CareHeader title="Dosage" onBack={onBack} />);
    fireEvent.press(view.getByLabelText(careBack));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(view.queryByText('For the family')).toBeNull();

    const withSubtitle = renderWithStore(
      <CareHeader title="Family" subtitle="For the family" icon="user" onBack={onBack} />,
    );
    expect(withSubtitle.getByText('For the family')).toBeTruthy();
  });
});
