import { act, renderHook } from '@testing-library/react-native';

import { useMinuteNow } from './useMinuteNow';

describe('useMinuteNow', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('holds still while offline and advances once a minute on duty', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-04T10:00:00.000Z'));

    const idle = renderHook(() => useMinuteNow(false));
    expect(idle.result.current).toBe(Date.parse('2026-12-04T10:00:00.000Z'));
    act(() => {
      jest.advanceTimersByTime(60_000);
    });
    expect(idle.result.current).toBe(Date.parse('2026-12-04T10:00:00.000Z'));
    idle.unmount();
    jest.setSystemTime(new Date('2026-12-04T10:00:00.000Z'));

    const view = renderHook(({ running }: { running: boolean }) => useMinuteNow(running), {
      initialProps: { running: true },
    });
    expect(view.result.current).toBe(Date.parse('2026-12-04T10:00:00.000Z'));
    act(() => {
      jest.advanceTimersByTime(60_000);
    });
    expect(view.result.current).toBe(Date.parse('2026-12-04T10:01:00.000Z'));
    view.rerender({ running: false });
    act(() => {
      jest.advanceTimersByTime(60_000);
    });
    expect(view.result.current).toBe(Date.parse('2026-12-04T10:01:00.000Z'));
    view.unmount();
  });
});
