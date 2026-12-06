import { NavigationContainer, useNavigation } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import { fireEvent, render } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  orderTrackingBack,
  orderTrackingId,
  orderTrackingStub,
  orderTrackingTitle,
} from '../../utils/copy';
import type { RiderStackParamList } from '../DashboardScreen/DashboardScreen';
import { OrderTrackingScreen, trackingBackStyle } from './OrderTrackingScreen';

const tall = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const Stack = createNativeStackNavigator<RiderStackParamList>();

function Start() {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open tracking"
      onPress={() => navigation.navigate('OrderTracking', { orderId: 'abcd-ef' })}
    >
      <Text>Start</Text>
    </Pressable>
  );
}

describe('OrderTrackingScreen', () => {
  it('shows the stub and returns to the previous screen', () => {
    expect(trackingBackStyle({ pressed: false })).toEqual(expect.arrayContaining([{ opacity: 1 }]));
    expect(trackingBackStyle({ pressed: true })).toEqual(
      expect.arrayContaining([{ opacity: 0.72 }]),
    );
    const view = render(
      <SafeAreaProvider initialMetrics={tall}>
        <NavigationContainer>
          <Stack.Navigator>
            <Stack.Screen name="Tabs" component={Start} />
            <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>,
    );
    fireEvent.press(view.getByLabelText('Open tracking'));
    expect(view.getByRole('header', { name: orderTrackingTitle })).toBeTruthy();
    expect(view.getByText(orderTrackingId('abcd-ef'))).toBeTruthy();
    expect(view.getByText(orderTrackingStub)).toBeTruthy();
    fireEvent.press(view.getByLabelText(orderTrackingBack));
    expect(view.getByText('Start')).toBeTruthy();
  });
});
