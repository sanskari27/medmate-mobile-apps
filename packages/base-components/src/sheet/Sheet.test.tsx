import { fireEvent } from '@testing-library/react-native';

import { Text } from '../text/Text';
import { renderUi } from '../../test/render';
import { Sheet } from './Sheet';

describe('Sheet', () => {
  it('hides when closed and dismisses when open', () => {
    const onClose = jest.fn();
    const view = renderUi(
      <>
        <Sheet visible={false} title="Hidden sheet" onClose={onClose} />
        <Sheet visible title="Sort by" onClose={onClose}>
          <Text>Price</Text>
        </Sheet>
      </>,
    );
    fireEvent.press(view.getByLabelText('Dismiss sheet'));
    expect(view.getByText('Price')).toBeTruthy();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps its last row above the system bar', () => {
    const safeArea = jest.requireMock<{ useSafeAreaInsets: () => object }>(
      'react-native-safe-area-context',
    );
    jest
      .spyOn(safeArea, 'useSafeAreaInsets')
      .mockReturnValue({ top: 0, right: 0, bottom: 48, left: 0 });
    const view = renderUi(<Sheet visible title="Sort by" onClose={() => undefined} />);
    let panel = view.getByText('Sort by').parent;
    while (panel && !panel.props.style?.paddingBottom) panel = panel.parent;
    expect(panel?.props.style.paddingBottom).toBe(48);
    jest.restoreAllMocks();
  });
});
