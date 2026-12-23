import { AccessibilityInfo, Animated } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import { Text } from '../text/Text';
import { Bump, Float, MotionProvider, Pressable, Pulse, Rise, useMotion } from './Motion';

function Probe() {
  return <Text>{useMotion() ? 'moving' : 'still'}</Text>;
}

const sunk = { transform: [{ scale: 0.98 }] };

describe('Motion', () => {
  let follow: (reduced: boolean) => void = () => undefined;
  const remove = jest.fn();

  beforeEach(() => {
    remove.mockClear();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_event, handler) => {
      follow = handler as unknown as typeof follow;
      return { remove } as unknown as ReturnType<typeof AccessibilityInfo.addEventListener>;
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('stays off without a provider, and follows the phone with one', async () => {
    expect(render(<Probe />).getByText('still')).toBeTruthy();
    const view = render(
      <MotionProvider>
        <Probe />
      </MotionProvider>,
    );
    expect(await view.findByText('moving')).toBeTruthy();
    act(() => follow(true));
    expect(view.getByText('still')).toBeTruthy();
    view.unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('sinks a touchable only while it is held', async () => {
    const onPressIn = jest.fn();
    const onPressOut = jest.fn();
    const view = render(
      <MotionProvider>
        <Probe />
        <Pressable accessibilityLabel="with" onPressIn={onPressIn} onPressOut={onPressOut} />
        <Pressable accessibilityLabel="without" />
      </MotionProvider>,
    );
    await view.findByText('moving');
    for (const label of ['with', 'without']) {
      fireEvent(view.getByLabelText(label), 'pressIn');
      expect(view.getByLabelText(label)).toHaveStyle(sunk);
      fireEvent(view.getByLabelText(label), 'pressOut');
      expect(view.getByLabelText(label)).not.toHaveStyle(sunk);
    }
    expect(onPressIn).toHaveBeenCalledTimes(1);
    expect(onPressOut).toHaveBeenCalledTimes(1);
  });

  it('keeps a held touchable still when motion is off', () => {
    const view = render(<Pressable accessibilityLabel="calm" />);
    fireEvent(view.getByLabelText('calm'), 'pressIn');
    expect(view.getByLabelText('calm')).not.toHaveStyle(sunk);
  });

  it('starts a late arrival out of place', async () => {
    const view = render(
      <MotionProvider>
        <Probe />
      </MotionProvider>,
    );
    await view.findByText('moving');
    const timing = jest.spyOn(Animated, 'timing');
    view.rerender(
      <MotionProvider>
        <Rise>
          <Text>arrived</Text>
        </Rise>
      </MotionProvider>,
    );
    expect(view.getByText('arrived')).toBeTruthy();
    expect(timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 0 }));
  });

  it('bumps when the value changes, or at once when asked to', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    const scene = (value: number) => (
      <MotionProvider>
        <Probe />
        <Bump value={value}>
          <Text>{String(value)}</Text>
        </Bump>
      </MotionProvider>
    );
    const view = render(scene(1));
    await view.findByText('moving');
    expect(timing).not.toHaveBeenCalled();
    view.rerender(scene(2));
    expect(timing).toHaveBeenCalledTimes(1);

    const still = render(
      <Rise>
        <Bump value={1} onMount />
      </Rise>,
    );
    expect(timing).toHaveBeenCalledTimes(2);
    still.unmount();
  });

  it('loops only while it runs', async () => {
    const stop = jest.fn();
    const start = jest.fn();
    const loop = jest
      .spyOn(Animated, 'loop')
      .mockReturnValue({ start, stop, reset: jest.fn() } as unknown as Animated.CompositeAnimation);
    const scene = (running: boolean) => (
      <MotionProvider>
        <Pulse>
          <Text>loading</Text>
        </Pulse>
        <Float by={8} running={running}>
          <Text>drifting</Text>
        </Float>
      </MotionProvider>
    );
    const view = render(scene(false));
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    view.rerender(scene(true));
    expect(loop).toHaveBeenCalledTimes(2);
    view.rerender(scene(false));
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
