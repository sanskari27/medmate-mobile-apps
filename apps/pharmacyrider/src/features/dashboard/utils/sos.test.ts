import { Alert } from 'react-native';

import { dialEmergency } from './sos';
import { sosUnavailable } from './copy';

describe('dialEmergency', () => {
  it('dials the saved emergency number', async () => {
    const open = jest.fn(async () => undefined);
    await dialEmergency('+91 98450 12345', open);
    expect(open).toHaveBeenCalledWith('tel:%2B919845012345');
  });

  it('alerts when the number is missing or the call is refused', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const open = jest.fn(async () => Promise.reject(new Error('Phone is unavailable')));
    await dialEmergency(null, open);
    await dialEmergency('123', open);
    await dialEmergency('+919845012345', open);
    expect(open).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenNthCalledWith(1, sosUnavailable);
    expect(alert).toHaveBeenNthCalledWith(2, sosUnavailable);
    expect(alert).toHaveBeenNthCalledWith(3, 'Phone is unavailable');
    alert.mockRestore();
  });
});
