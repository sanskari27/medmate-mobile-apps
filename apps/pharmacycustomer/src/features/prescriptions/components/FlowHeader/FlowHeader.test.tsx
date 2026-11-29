import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import { backLabel } from '../../utils/copy';
import { FlowHeader } from './FlowHeader';

describe('FlowHeader', () => {
  it('shows a title, an optional subtitle, and goes back', () => {
    const onBack = jest.fn();
    const view = renderWithStore(
      <FlowHeader title="Upload" subtitle="A photo or PDF" onBack={onBack} />,
    );
    expect(view.getByText('A photo or PDF')).toBeTruthy();
    fireEvent.press(view.getByLabelText(backLabel));
    expect(onBack).toHaveBeenCalledTimes(1);
    const bare = renderWithStore(<FlowHeader title="Upload" onBack={jest.fn()} />);
    expect(bare.queryByText('A photo or PDF')).toBeNull();
  });
});
