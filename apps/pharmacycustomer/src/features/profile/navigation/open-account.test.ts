import type { AccountAction } from '../screens/AccountScreen/AccountScreen';
import { openAccount } from './open-account';
import { doctorCallQuestion } from '../utils/copy';

const actions: AccountAction[] = [
  'edit',
  'checkout',
  'orders',
  'offers',
  'refer',
  'prescriptions',
  'requests',
  'dosage',
  'family',
  'consultation',
  'addresses',
  'notifications',
  'privacy',
  'help',
  'terms',
  'policy',
  'payments',
  'partner',
];

describe('openAccount', () => {
  it('opens the screen for each account row that has one', () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn() };
    const onAddresses = jest.fn();
    for (const action of actions) openAccount(navigation, onAddresses, action);
    expect(navigation.navigate).toHaveBeenCalledWith('Profile');
    expect(navigation.navigate).toHaveBeenCalledWith('Cart');
    expect(navigation.navigate).toHaveBeenCalledWith('Orders');
    expect(navigation.navigate).toHaveBeenCalledWith('Prescriptions');
    expect(navigation.navigate).toHaveBeenCalledWith('MedicineRequests');
    expect(navigation.navigate).toHaveBeenCalledWith('Dosage');
    expect(navigation.navigate).toHaveBeenCalledWith('Family');
    expect(navigation.navigate).toHaveBeenCalledWith('Privacy');
    expect(navigation.navigate).toHaveBeenCalledWith('Offers');
    expect(navigation.navigate).toHaveBeenCalledWith('Refer');
    expect(navigation.navigate).toHaveBeenCalledWith('Help');
    expect(navigation.navigate).toHaveBeenCalledWith('Help', { question: doctorCallQuestion });
    expect(navigation.navigate).toHaveBeenCalledWith('Legal', { document: 'terms' });
    expect(navigation.navigate).toHaveBeenCalledWith('Legal', { document: 'privacy' });
    expect(navigation.navigate).toHaveBeenCalledWith('Legal', { document: 'payments' });
    expect(navigation.navigate).toHaveBeenCalledWith('Partner');
    expect(onAddresses).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledTimes(17);
  });
});
