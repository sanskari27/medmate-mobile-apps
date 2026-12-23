import { Text } from 'react-native';
import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../test/render';
import { ScreenHeader } from './ScreenHeader';

describe('ScreenHeader', () => {
  it('shows the title, goes back, and holds an action and content', () => {
    const onBack = jest.fn();
    const view = renderWithStore(
      <ScreenHeader title="Family" backLabel="Back" onBack={onBack} action={<Text>Edit</Text>}>
        <Text>Four people</Text>
      </ScreenHeader>,
    );
    expect(view.getByRole('header')).toHaveTextContent('Family');
    expect(view.getByText('Edit')).toBeTruthy();
    expect(view.getByText('Four people')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('leaves out the back button on a first screen', () => {
    const view = renderWithStore(<ScreenHeader title="Family" backLabel="Back" />);
    expect(view.queryByLabelText('Back')).toBeNull();
  });
});
