import { act, renderHook } from '@testing-library/react-native';

const mockOpenedApp = jest.fn(() => false);
const mockListenTap = jest.fn((onTap: () => void) => {
  void onTap;
  return () => undefined;
});

jest.mock('../../../services/notifications', () => ({
  doseAlarmOpenedApp: () => mockOpenedApp(),
  listenDoseAlarmTap: (onTap: () => void) => mockListenTap(onTap),
}));

import { useDoseAlarmNavigation } from './useDoseAlarmNavigation';

describe('useDoseAlarmNavigation', () => {
  beforeEach(() => {
    mockOpenedApp.mockReset();
    mockListenTap.mockReset();
  });

  it('opens Dosage for a launch tap and for a later tap', () => {
    const openDosage = jest.fn();
    const remove = jest.fn();
    let listener: (() => void) | null = null;
    mockOpenedApp.mockReturnValue(true);
    mockListenTap.mockImplementation((onTap) => {
      listener = onTap;
      return remove;
    });

    const hook = renderHook(() => useDoseAlarmNavigation(openDosage));
    expect(openDosage).toHaveBeenCalledTimes(1);

    act(() => {
      listener?.();
    });
    expect(openDosage).toHaveBeenCalledTimes(2);

    hook.unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('skips the launch open when the app was not started from a dose alarm', () => {
    mockOpenedApp.mockReturnValue(false);
    mockListenTap.mockReturnValue(() => undefined);
    const openDosage = jest.fn();
    renderHook(() => useDoseAlarmNavigation(openDosage));
    expect(openDosage).not.toHaveBeenCalled();
  });
});
