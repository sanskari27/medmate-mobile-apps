import { doctorCallQuestion } from '../utils/copy';
import type { AccountAction } from '../screens/AccountScreen/AccountScreen';

type AccountNavigation = {
  navigate: (name: string, params?: object) => void;
  goBack: () => void;
};

export function openAccount(
  navigation: AccountNavigation,
  onAddresses: () => void,
  action: AccountAction,
): void {
  if (action === 'edit') navigation.navigate('Profile');
  else if (action === 'checkout') navigation.navigate('Cart');
  else if (action === 'orders') navigation.navigate('Orders');
  else if (action === 'prescriptions') navigation.navigate('Prescriptions');
  else if (action === 'requests') navigation.navigate('MedicineRequests');
  else if (action === 'dosage') navigation.navigate('Dosage');
  else if (action === 'family') navigation.navigate('Family');
  else if (action === 'addresses') onAddresses();
  else if (action === 'notifications' || action === 'privacy') navigation.navigate('Privacy');
  else if (action === 'offers') navigation.navigate('Offers');
  else if (action === 'refer') navigation.navigate('Refer');
  else if (action === 'help') navigation.navigate('Help');
  else if (action === 'consultation') navigation.navigate('Help', { question: doctorCallQuestion });
  else if (action === 'terms') navigation.navigate('Legal', { document: 'terms' });
  else if (action === 'policy') navigation.navigate('Legal', { document: 'privacy' });
  else if (action === 'payments') navigation.navigate('Legal', { document: 'payments' });
  else navigation.navigate('Partner');
}
