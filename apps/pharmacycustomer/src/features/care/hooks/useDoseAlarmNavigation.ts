import { useEffect } from 'react';

import {
  doseAlarmOpenedApp,
  listenDoseAlarmTap,
} from '../../../services/notifications';

/** Opens Dosage when a dose alarm is tapped, including a cold start from the notification. */
export function useDoseAlarmNavigation(openDosage: () => void) {
  useEffect(() => {
    if (doseAlarmOpenedApp()) openDosage();
    return listenDoseAlarmTap(openDosage);
  }, [openDosage]);
}
