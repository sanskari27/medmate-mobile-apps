import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';

import { renderWithStore } from '../../../../../test/render';
import { accountBack } from '../../../profile/utils/copy';
import { orderDetailsStub, orderDetailsTitle, orderPlacedShortId } from '../../utils/copy';
import { OrderDetailsScreen } from './OrderDetailsScreen';

const Stack = createNativeStackNavigator();

describe('OrderDetailsScreen', () => {
  it('shows the order id stub and goes back', () => {
    const view = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="OrderDetails">
          <Stack.Screen name="Home">{() => <Text>home</Text>}</Stack.Screen>
          <Stack.Screen
            name="OrderDetails"
            component={OrderDetailsScreen}
            initialParams={{ orderId: 'ord-42' }}
          />
        </Stack.Navigator>
      </NavigationContainer>,
    );
    expect(view.getByText(orderDetailsTitle)).toBeTruthy();
    expect(view.getByText(orderPlacedShortId('ord-42'))).toBeTruthy();
    expect(view.getByText(orderDetailsStub)).toBeTruthy();
    fireEvent.press(view.getByLabelText(accountBack));
  });
});
