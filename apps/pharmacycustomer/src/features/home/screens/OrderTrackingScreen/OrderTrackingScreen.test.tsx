import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';

import { renderWithStore } from '../../../../../test/render';
import { accountBack } from '../../../profile/utils/copy';
import { orderPlacedShortId, orderTrackingStub, orderTrackingTitle } from '../../utils/copy';
import { OrderTrackingScreen } from './OrderTrackingScreen';

const Stack = createNativeStackNavigator();

describe('OrderTrackingScreen', () => {
  it('shows the tracking stub and goes back', () => {
    const view = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="OrderTracking">
          <Stack.Screen name="Home" component={() => <Text>home</Text>} />
          <Stack.Screen
            name="OrderTracking"
            component={OrderTrackingScreen}
            initialParams={{ orderId: 'ord-42' }}
          />
        </Stack.Navigator>
      </NavigationContainer>,
    );
    expect(view.getByText(orderTrackingTitle)).toBeTruthy();
    expect(view.getByText(orderPlacedShortId('ord-42'))).toBeTruthy();
    expect(view.getByText(orderTrackingStub)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
  });
});
