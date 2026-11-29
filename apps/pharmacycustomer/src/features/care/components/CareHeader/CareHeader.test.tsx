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
      <CareHeader
        title="Family"
        headline="For the "
        accent="family"
        subtitle="Under the headline"
        onBack={onBack}
      />,
    );
    expect(withSubtitle.getByText('family')).toBeTruthy();
    expect(withSubtitle.getByText('Under the headline')).toBeTruthy();
    const headlineOnly = renderWithStore(
      <CareHeader title="Add" headline="What do you " onBack={onBack} />,
    );
    expect(headlineOnly.getByText('What do you ')).toBeTruthy();
  });
});
