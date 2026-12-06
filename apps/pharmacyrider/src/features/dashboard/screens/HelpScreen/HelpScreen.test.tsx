import type { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  contactSupport,
  helpBack,
  helpSearch,
  helpTitle,
  issuesSignIn,
  issuesTitle,
  stillNeedHelp,
} from '../../utils/copy';
import { HelpScreen } from './HelpScreen';
import { IssuesScreen } from './IssuesScreen';

const tall = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const Stack = createNativeStackNavigator();

function renderHelp(ui: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={tall}>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Help">{() => ui}</Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>,
  );
}

describe('HelpScreen', () => {
  it('filters questions and opens issues', () => {
    const onBack = jest.fn();
    const onSupport = jest.fn();
    const view = renderHelp(<HelpScreen onBack={onBack} onSupport={onSupport} />);
    expect(view.getByText(helpTitle)).toBeTruthy();
    expect(view.getByText(/nearest online rider/)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Why am I not getting orders?'));
    expect(view.queryByText(/nearest online rider/)).toBeNull();
    fireEvent.press(view.getByLabelText('Why am I not getting orders?'));
    expect(view.getByText(/nearest online rider/)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Pickup'));
    expect(view.getByText(/Do not take the parcel/)).toBeTruthy();
    fireEvent.press(view.getByLabelText('What if the seal is broken?'));
    expect(view.queryByText(/Do not take the parcel/)).toBeNull();
    fireEvent.changeText(view.getByPlaceholderText(helpSearch), '  payout');
    expect(view.getByText('When do I get paid?')).toBeTruthy();
    fireEvent.changeText(view.getByPlaceholderText(helpSearch), 'zzzz');
    expect(view.queryByText('When do I get paid?')).toBeNull();
    expect(view.getByText(stillNeedHelp)).toBeTruthy();
    fireEvent.press(view.getByLabelText(contactSupport));
    fireEvent.press(view.getByLabelText(helpBack));
    expect(onSupport).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('IssuesScreen', () => {
  it('asks the rider to sign in', () => {
    const onBack = jest.fn();
    const view = renderHelp(<IssuesScreen token="" onBack={onBack} onOpen={() => undefined} />);
    expect(view.getByText(issuesTitle)).toBeTruthy();
    expect(view.getByText(issuesSignIn)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
