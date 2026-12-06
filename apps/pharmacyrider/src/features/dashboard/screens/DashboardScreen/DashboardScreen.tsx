import { Icon } from '@medmate/base-components';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, useNavigation, type NavigationProp } from '@react-navigation/native';
import { semantic } from '@medmate/theme';

import { useEffect } from 'react';

import type { PresenceApi } from '../../api/presence.api';
import { RiderTabBar } from '../../components/RiderTabBar/RiderTabBar';
import { RiderNameProvider } from '../../rider-name';
import { accountTab, earningTab, homeTab, ordersTab } from '../../utils/copy';
import { subscribeOrderRefresh } from '../../../../services/push/target';
import { AccountScreen } from '../AccountScreen/AccountScreen';
import { EarningScreen } from '../EarningScreen/EarningScreen';
import { HomeScreen } from '../HomeScreen/HomeScreen';
import { OrdersScreen } from '../OrdersScreen/OrdersScreen';

export type RiderTabParamList = {
  Home: undefined;
  Orders: undefined;
  Earning: undefined;
  Account: undefined;
};

export type DashboardScreenProps = {
  name?: string | null;
  online?: boolean;
  token?: string;
  presence?: PresenceApi;
};

const Tab = createBottomTabNavigator<RiderTabParamList>();

export function DashboardScreen({
  name = null,
  online = false,
  token = '',
  presence,
}: DashboardScreenProps) {
  return (
    <RiderNameProvider name={name}>
      <NavigationContainer>
        <Tab.Navigator
          tabBar={RiderTabBar}
          detachInactiveScreens={false}
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: semantic.page },
          }}
        >
          <Tab.Screen
            name="Home"
            options={{
              title: homeTab,
              tabBarIcon: ({ color, size }) => <Icon name="home" color={color} size={size} />,
            }}
          >
            {() => <HomeRoute online={online} token={token} presence={presence} />}
          </Tab.Screen>
          <Tab.Screen
            name="Orders"
            options={{
              title: ordersTab,
              tabBarIcon: ({ color, size }) => <Icon name="box" color={color} size={size} />,
            }}
          >
            {() => <OrdersScreen token={token} />}
          </Tab.Screen>
          <Tab.Screen
            name="Earning"
            component={EarningScreen}
            options={{
              title: earningTab,
              tabBarIcon: ({ color, size }) => <Icon name="wallet" color={color} size={size} />,
            }}
          />
          <Tab.Screen
            name="Account"
            component={AccountScreen}
            options={{
              title: accountTab,
              tabBarIcon: ({ color, size }) => <Icon name="user" color={color} size={size} />,
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </RiderNameProvider>
  );
}

function HomeRoute({
  online,
  token,
  presence,
}: {
  online: boolean;
  token: string;
  presence?: PresenceApi;
}) {
  const navigation = useNavigation<NavigationProp<RiderTabParamList>>();
  useEffect(() => subscribeOrderRefresh(() => navigation.navigate('Orders')), [navigation]);
  return <HomeScreen online={online} token={token} presence={presence} />;
}
