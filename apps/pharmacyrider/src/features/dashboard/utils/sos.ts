import { Alert } from 'react-native';

import { openTripLink } from '../screens/OrderTrackingScreen/trip';
import { sosUnavailable } from './copy';
import { phoneTel } from './phone';

export async function dialEmergency(
  phone: string | null,
  open: (url: string) => Promise<unknown>,
): Promise<void> {
  const url = phoneTel(phone);
  if (!url) {
    Alert.alert(sosUnavailable);
    return;
  }
  const problem = await openTripLink(url, open);
  if (problem) Alert.alert(problem);
}
