import { semantic } from '@medmate/theme';
import { Platform, StyleSheet } from 'react-native';

import { renderUi } from '../../test/render';
import { Text } from './Text';

describe('Text', () => {
  it('renders a variant with a class and a style override', () => {
    const view = renderUi(
      <Text
        variant="title3"
        color={semantic.text}
        className="text-semantic-text"
        style={{ fontSize: 20 }}
      >
        Hello
      </Text>,
    );
    expect(view.getByText('Hello')).toBeTruthy();
  });

  it('uses the body variant by default', () => {
    const view = renderUi(<Text>Column</Text>);
    expect(view.getByText('Column')).toBeTruthy();
  });

  it('leaves a spare point after the words on Android only', () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android');
    const view = renderUi(<Text>Fastest</Text>);
    expect(StyleSheet.flatten(view.getByText('Fastest').props.style).paddingEnd).toBe(1);
    platform.replaceValue('ios');
    const other = renderUi(<Text>Nearest</Text>);
    expect(StyleSheet.flatten(other.getByText('Nearest').props.style).paddingEnd).toBeUndefined();
    platform.restore();
  });
});
