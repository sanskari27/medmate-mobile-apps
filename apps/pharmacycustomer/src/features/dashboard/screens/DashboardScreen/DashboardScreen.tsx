import { useCallback, useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  useIsFocused,
  useNavigation,
  useRoute,
  type NavigatorScreenParams,
  type RouteProp,
} from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import { Icon, useTheme } from '@medmate/base-components';

import { AddressFlow } from '../../../address/screens/AddressFlow/AddressFlow';
import { useDoseAlarmNavigation } from '../../../care/hooks/useDoseAlarmNavigation';
import { useCustomerPush } from '../../hooks/useCustomerPush';
import { AddMedicineScreen } from '../../../care/screens/AddMedicineScreen/AddMedicineScreen';
import { DosageScreen } from '../../../care/screens/DosageScreen/DosageScreen';
import { FamilyMemberScreen } from '../../../care/screens/FamilyMemberScreen/FamilyMemberScreen';
import { FamilyScreen } from '../../../care/screens/FamilyScreen/FamilyScreen';
import { ScheduleFromPrescriptionScreen } from '../../../care/screens/ScheduleFromPrescriptionScreen/ScheduleFromPrescriptionScreen';
import { CartScreen } from '../../../home/screens/CartScreen/CartScreen';
import { ChatScreen } from '../../../home/screens/ChatScreen/ChatScreen';
import { ChatThreadScreen } from '../../../home/screens/ChatThreadScreen/ChatThreadScreen';
import { CategoryListingScreen } from '../../../home/screens/CategoryListingScreen/CategoryListingScreen';
import { OrderDetailsScreen } from '../../../home/screens/OrderDetailsScreen';
import { OrderPlacedScreen } from '../../../home/screens/OrderPlacedScreen';
import { PaymentScreen } from '../../../home/screens/PaymentScreen';
import { OrdersScreen } from '../../../home/screens/OrdersScreen';
import { OrderTrackingScreen } from '../../../home/screens/OrderTrackingScreen';
import {
  HomeScreen,
  openAccount,
  openCategory,
  openOffers,
  openOrders,
  openPharmacy,
  openProduct,
  openRequests,
  openSearch,
} from '../../../home/screens/HomeScreen/HomeScreen';
import { PharmaciesScreen } from '../../../home/screens/PharmaciesScreen/PharmaciesScreen';
import { PharmacyScreen } from '../../../home/screens/PharmacyScreen/PharmacyScreen';
import { ProductScreen } from '../../../home/screens/ProductScreen/ProductScreen';
import { PrescriptionDetailScreen } from '../../../prescriptions/screens/PrescriptionDetailScreen/PrescriptionDetailScreen';
import { PrescriptionFileScreen } from '../../../prescriptions/screens/PrescriptionFileScreen/PrescriptionFileScreen';
import { PrescriptionsScreen } from '../../../prescriptions/screens/PrescriptionsScreen/PrescriptionsScreen';
import { UploadPrescriptionScreen } from '../../../prescriptions/screens/UploadPrescriptionScreen/UploadPrescriptionScreen';
import { MedicineRequestScreen } from '../../../requests/screens/MedicineRequestScreen/MedicineRequestScreen';
import { MedicineRequestsScreen } from '../../../requests/screens/MedicineRequestsScreen/MedicineRequestsScreen';
import {
  AccountRoute,
  HelpRoute,
  LegalRoute,
  PartnerRoute,
  PrivacyRoute,
  ProfileRoute,
  ReferRoute,
} from '../../../profile/navigation/AccountRoutes';
import { OffersScreen } from '../../../home/screens/OffersScreen';
import { SearchScreen } from '../../../home/screens/SearchScreen/SearchScreen';
import { chatTitle, homeTab, pharmacyTab } from '../../../home/utils/copy';
import { useAppDispatch } from '../../../../hooks/use-store';
import { HomeTabBar } from '../../components/HomeTabBar';
import { runCartAction } from '../../../home/store/cart.thunks';

export type HomeTabParamList = {
  Home: undefined;
  Pharmacies: undefined;
  Chat: undefined;
};

export type DashboardStackParamList = {
  Tabs: NavigatorScreenParams<HomeTabParamList> | undefined;
  ChatThread: { caseId: string };
  Cart: undefined;
  Pharmacy: { pharmacyId: string };
  Search: { query?: string } | undefined;
  Product: { productId: string };
  CategoryListing: { category: string };
  Dosage: { memberId?: string; date?: string } | undefined;
  AddMedicine: { scheduleId?: string; memberId?: string } | undefined;
  ScheduleFromPrescription: { prescriptionId?: string } | undefined;
  Family: undefined;
  FamilyMember: { memberId?: string } | undefined;
  UploadPrescription: { purpose?: 'cart' | 'request' | 'library' } | undefined;
  Prescriptions: undefined;
  PrescriptionDetail: { uploadId: string; purpose?: 'cart' | 'request' | 'library' };
  PrescriptionFile: { uploadId: string; fileName: string; contentType: string };
  OrderPlaced: { orderId: string };
  Payment: { orderId: string };
  OrderTracking: { orderId: string };
  Orders: undefined;
  MedicineRequests: undefined;
  MedicineRequest: { prescriptionUploadId?: string } | undefined;
  Account: undefined;
  Profile: undefined;
  Privacy: undefined;
  Refer: undefined;
  Help: { question?: string } | undefined;
  Legal: { document: 'terms' | 'privacy' | 'payments' };
  Partner: undefined;
  Offers: undefined;
  OrderDetails: { orderId: string };
  AddressPicker: undefined;
};

const Tab = createBottomTabNavigator<HomeTabParamList>();
const Stack = createNativeStackNavigator<DashboardStackParamList>();

export function DashboardScreen() {
  const { semantic } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: semantic.page },
      }}
    >
      <Stack.Screen name="Tabs" component={HomeTabs} />
      <Stack.Screen name="ChatThread" component={ChatThreadRoute} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="Pharmacy" component={PharmacyScreen} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="Product" component={ProductScreen} />
      <Stack.Screen name="CategoryListing" component={CategoryListingScreen} />
      <Stack.Screen name="Dosage" component={DosageScreen} />
      <Stack.Screen name="AddMedicine" component={AddMedicineScreen} />
      <Stack.Screen name="ScheduleFromPrescription" component={ScheduleFromPrescriptionScreen} />
      <Stack.Screen name="Family" component={FamilyScreen} />
      <Stack.Screen name="FamilyMember" component={FamilyMemberScreen} />
      <Stack.Screen name="UploadPrescription" component={UploadPrescriptionScreen} />
      <Stack.Screen name="Prescriptions" component={PrescriptionsScreen} />
      <Stack.Screen name="PrescriptionDetail" component={PrescriptionDetailScreen} />
      <Stack.Screen name="PrescriptionFile" component={PrescriptionFileScreen} />
      <Stack.Screen name="MedicineRequests" component={MedicineRequestsScreen} />
      <Stack.Screen name="MedicineRequest" component={MedicineRequestScreen} />
      <Stack.Screen name="Account" component={AccountRoute} />
      <Stack.Screen name="Profile" component={ProfileRoute} />
      <Stack.Screen name="Privacy" component={PrivacyRoute} />
      <Stack.Screen name="Refer" component={ReferRoute} />
      <Stack.Screen name="Help" component={HelpRoute} />
      <Stack.Screen name="Legal" component={LegalRoute} />
      <Stack.Screen name="Partner" component={PartnerRoute} />
      <Stack.Screen name="Offers" component={OffersRoute} />
      <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />
      <Stack.Screen name="OrderPlaced" component={OrderPlacedScreen} />
      <Stack.Screen name="Payment" component={PaymentScreen} />
      <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
      <Stack.Screen name="Orders" component={OrdersScreen} />
      <Stack.Screen name="AddressPicker" component={AddressPickerRoute} />
    </Stack.Navigator>
  );
}

function AddressPickerRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return <AddressFlow onClose={() => navigation.goBack()} />;
}

function ChatRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return <ChatScreen onOpen={(caseId) => navigation.navigate('ChatThread', { caseId })} />;
}

function ChatThreadRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'ChatThread'>>();
  return <ChatThreadScreen caseId={route.params.caseId} onBack={() => navigation.goBack()} />;
}

function HomeRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <HomeScreen
      awake={useIsFocused()}
      onSeeAll={() => navigation.navigate('Tabs', { screen: 'Pharmacies' })}
      onPharmacy={(pharmacyId) => openPharmacy(navigation, pharmacyId)}
      onSearch={() => openSearch(navigation)}
      onUpload={() => navigation.navigate('UploadPrescription')}
      onRequest={() => openRequests(navigation)}
      onCategory={(category) => openCategory(navigation, category)}
      onProfile={() => openAccount(navigation)}
      onOffers={() => openOffers(navigation)}
      onOrders={() => openOrders(navigation)}
      onProduct={(productId) => openProduct(navigation, productId)}
      onCart={() => navigation.navigate('Cart', undefined, { pop: true })}
      onAddress={() => navigation.navigate('AddressPicker')}
    />
  );
}

function OffersRoute() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <OffersScreen
      onBack={() => navigation.goBack()}
      onRefer={() => navigation.navigate('Refer')}
      onCheckout={() => navigation.navigate('Cart', undefined, { pop: true })}
    />
  );
}

function HomeTabs() {
  const { semantic } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const openDosage = useCallback(() => {
    navigation.navigate('Dosage');
  }, [navigation]);
  useDoseAlarmNavigation(openDosage);
  const dispatch = useAppDispatch();
  useEffect(() => {
    void dispatch(runCartAction({ kind: 'load' }));
  }, [dispatch]);
  useCustomerPush(navigation);

  return (
    <Tab.Navigator
      tabBar={(props) => <HomeTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: semantic.page },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeRoute}
        options={{
          title: homeTab,
          tabBarIcon: ({ color, size }) => <Icon name="home" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Pharmacies"
        component={PharmaciesScreen}
        options={{
          title: pharmacyTab,
          tabBarIcon: ({ color, size }) => <Icon name="store" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatRoute}
        options={{
          title: chatTitle,
          tabBarIcon: ({ color, size }) => <Icon name="chat" color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}
