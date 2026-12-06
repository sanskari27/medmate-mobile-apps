import { Icon } from '@medmate/base-components';
import {
  createBottomTabNavigator,
  type BottomTabNavigationProp,
} from '@react-navigation/bottom-tabs';
import {
  NavigationContainer,
  useFocusEffect,
  useNavigation,
  useRoute,
  type CompositeNavigationProp,
  type RouteProp,
} from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import { semantic } from '@medmate/theme';

import { useCallback, useEffect, useState } from 'react';

import type { PresenceApi } from '../../api/presence.api';
import { RideOfferSheet } from '../../components/RideOfferSheet/RideOfferSheet';
import { RiderTabBar } from '../../components/RiderTabBar/RiderTabBar';
import { RiderNameProvider } from '../../rider-name';
import { accountTab, earningTab, homeTab, ordersTab } from '../../utils/copy';
import { subscribeOrderRefresh } from '../../../../services/push/target';
import { AccountScreen } from '../AccountScreen/AccountScreen';
import { EarningScreen } from '../EarningScreen/EarningScreen';
import { HelpScreen } from '../HelpScreen/HelpScreen';
import { IssuesScreen } from '../HelpScreen/IssuesScreen';
import { IssueThreadScreen } from '../HelpScreen/IssueThreadScreen';
import { HomeScreen } from '../HomeScreen/HomeScreen';
import { OrderTrackingScreen } from '../OrderTrackingScreen/OrderTrackingScreen';
import { OrdersScreen } from '../OrdersScreen/OrdersScreen';

export type RiderTabParamList = {
  Home: undefined;
  Orders: undefined;
  Earning: undefined;
  Account: undefined;
};

export type RiderStackParamList = {
  Tabs: undefined;
  OrderTracking: { orderId: string };
  Help: undefined;
  Issues: undefined;
  IssueThread: { caseId: string };
};

type HomeNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<RiderTabParamList, 'Home'>,
  NativeStackNavigationProp<RiderStackParamList>
>;

export type DashboardScreenProps = {
  name?: string | null;
  online?: boolean;
  token?: string;
  accountId?: string;
  emergencyPhone?: string | null;
  presence?: PresenceApi;
};

const Tab = createBottomTabNavigator<RiderTabParamList>();
const Stack = createNativeStackNavigator<RiderStackParamList>();

export function DashboardScreen({
  name = null,
  online = false,
  token = '',
  accountId = '',
  emergencyPhone = null,
  presence,
}: DashboardScreenProps) {
  return (
    <RiderNameProvider name={name}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: semantic.page },
          }}
        >
          <Stack.Screen name="Tabs">
            {() => (
              <RiderTabs
                online={online}
                token={token}
                emergencyPhone={emergencyPhone}
                presence={presence}
              />
            )}
          </Stack.Screen>
          <Stack.Screen
            name="OrderTracking"
            options={{ gestureEnabled: false, fullScreenGestureEnabled: false }}
          >
            {() => <OrderTrackingScreen token={token} emergencyPhone={emergencyPhone} />}
          </Stack.Screen>
          <Stack.Screen name="Help" component={HelpRoute} />
          <Stack.Screen name="Issues">{() => <IssuesRoute token={token} />}</Stack.Screen>
          <Stack.Screen name="IssueThread">
            {() => <IssueThreadRoute token={token} accountId={accountId} />}
          </Stack.Screen>
        </Stack.Navigator>
        <RideOfferSheet token={token} />
      </NavigationContainer>
    </RiderNameProvider>
  );
}

function RiderTabs({
  online,
  token,
  emergencyPhone,
  presence,
}: {
  online: boolean;
  token: string;
  emergencyPhone: string | null;
  presence?: PresenceApi;
}) {
  return (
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
        {() => (
          <HomeRoute
            online={online}
            token={token}
            emergencyPhone={emergencyPhone}
            presence={presence}
          />
        )}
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
  );
}

function HomeRoute({
  online,
  token,
  emergencyPhone,
  presence,
}: {
  online: boolean;
  token: string;
  emergencyPhone: string | null;
  presence?: PresenceApi;
}) {
  const navigation = useNavigation<HomeNavigation>();
  const [reload, setReload] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setReload((value) => value + 1);
    }, []),
  );
  useEffect(() => subscribeOrderRefresh(() => navigation.navigate('Orders')), [navigation]);
  return (
    <HomeScreen
      online={online}
      token={token}
      presence={presence}
      emergencyPhone={emergencyPhone}
      reload={reload}
      onOpenOrder={(orderId) => navigation.navigate('OrderTracking', { orderId })}
    />
  );
}

function HelpRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  return (
    <HelpScreen
      onBack={() => navigation.goBack()}
      onSupport={() => navigation.navigate('Issues')}
    />
  );
}

function IssuesRoute({ token }: { token: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  return (
    <IssuesScreen
      token={token}
      onBack={() => navigation.goBack()}
      onOpen={(caseId) => navigation.navigate('IssueThread', { caseId })}
    />
  );
}

function IssueThreadRoute({ token, accountId }: { token: string; accountId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<RiderStackParamList>>();
  const route = useRoute<RouteProp<RiderStackParamList, 'IssueThread'>>();
  return (
    <IssueThreadScreen
      token={token}
      accountId={accountId}
      caseId={route.params.caseId}
      onBack={() => navigation.goBack()}
    />
  );
}
