import { useNavigation, type RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useAppDispatch } from '../../../hooks/use-store';
import type { DashboardStackParamList } from '../../dashboard/screens/DashboardScreen/DashboardScreen';
import { AccountScreen } from '../screens/AccountScreen/AccountScreen';
import { HelpScreen } from '../screens/HelpScreen/HelpScreen';
import { LegalScreen } from '../screens/LegalScreen/LegalScreen';
import { PartnerScreen } from '../screens/PartnerScreen/PartnerScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen/PrivacyScreen';
import { ProfileFormScreen } from '../screens/ProfileFormScreen/ProfileFormScreen';
import { ReferScreen } from '../screens/ReferScreen/ReferScreen';
import { deleteProfile } from '../store/profile.slice';
import { openAccount } from './open-account';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function AccountRoute() {
  const navigation = useNavigation<Navigation>();
  return (
    <AccountScreen
      onBack={() => navigation.goBack()}
      onOpen={(action) =>
        openAccount(navigation, () => navigation.navigate('AddressPicker'), action)
      }
    />
  );
}

export function ProfileRoute() {
  const navigation = useNavigation<Navigation>();
  return (
    <ProfileFormScreen
      onBack={() => navigation.goBack()}
      onPrivacy={() => navigation.navigate('Privacy')}
    />
  );
}

export function PrivacyRoute() {
  const navigation = useNavigation<Navigation>();
  return (
    <PrivacyScreen
      onBack={() => navigation.goBack()}
      onEdit={() => navigation.navigate('Profile')}
      onPolicy={() => navigation.navigate('Legal', { document: 'privacy' })}
      onTerms={() => navigation.navigate('Legal', { document: 'terms' })}
    />
  );
}

export function ReferRoute() {
  const navigation = useNavigation<Navigation>();
  return (
    <ReferScreen
      onBack={() => navigation.goBack()}
      onCheckout={() => navigation.navigate('Cart', undefined, { pop: true })}
    />
  );
}

export function HelpRoute() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Help'>>();
  return (
    <HelpScreen
      question={route.params?.question}
      onBack={() => navigation.goBack()}
      onPolicy={() => navigation.navigate('Legal', { document: 'privacy' })}
      onTerms={() => navigation.navigate('Legal', { document: 'terms' })}
    />
  );
}

export function LegalRoute() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Legal'>>();
  const dispatch = useAppDispatch();
  return (
    <LegalScreen
      document={route.params.document}
      onBack={() => navigation.goBack()}
      onOpen={(document) => navigation.navigate('Legal', { document })}
      onHelp={() => navigation.navigate('Help')}
      onDelete={() => void dispatch(deleteProfile())}
    />
  );
}

export function PartnerRoute() {
  const navigation = useNavigation<Navigation>();
  return <PartnerScreen onBack={() => navigation.goBack()} />;
}
