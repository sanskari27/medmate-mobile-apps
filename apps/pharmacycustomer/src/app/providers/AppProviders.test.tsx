import { act, render } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { Text, useTheme } from '@medmate/base-components';

import { AppProviders } from './AppProviders';

function Probe() {
  return <Text>{useTheme().scheme}</Text>;
}

describe('AppProviders', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    ['unspecified', 'light'],
  ] as const)('shows a phone set to %s in %s', async (phone, shown) => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(phone);
    const view = render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    );
    await act(async () => undefined);
    expect(view.getByText(shown)).toBeTruthy();
  });
});
