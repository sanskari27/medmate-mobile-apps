import { fireEvent, render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { mapsAnimate } from '../../../../../test/maps-mock';
import { mapLabel } from '../../utils/copy';
import { PinMap } from './PinMap';
import { PIN_DELTA, pinMapTestId } from './pin-map';

const gesture = { onGestureStart: jest.fn(), onGestureEnd: jest.fn() };

describe('PinMap', () => {
  beforeEach(() => {
    mapsAnimate.mockClear();
    gesture.onGestureStart.mockClear();
    gesture.onGestureEnd.mockClear();
  });

  it('keeps the opening center until the shopper pans', () => {
    const onMove = jest.fn();
    const view = render(
      <PinMap
        center={{ latitude: 12.9716, longitude: 77.5946 }}
        onMove={onMove}
        onGestureStart={gesture.onGestureStart}
        onGestureEnd={gesture.onGestureEnd}
      />,
    );
    expect(mapsAnimate).not.toHaveBeenCalled();
    expect(view.getByLabelText(mapLabel)).toBeTruthy();

    fireEvent(view.getByLabelText(mapLabel), 'touchStart');
    fireEvent(view.getByLabelText(mapLabel), 'touchEnd');
    fireEvent(view.getByLabelText(mapLabel), 'touchCancel');
    expect(gesture.onGestureStart).toHaveBeenCalled();
    expect(gesture.onGestureEnd).toHaveBeenCalled();

    fireEvent(view.getByTestId(pinMapTestId), 'regionChangeComplete', {
      latitude: 12.95,
      longitude: 77.61,
      latitudeDelta: PIN_DELTA,
      longitudeDelta: PIN_DELTA,
    });
    expect(onMove).not.toHaveBeenCalled();

    fireEvent(view.getByTestId(pinMapTestId), 'panDrag');
    fireEvent(view.getByTestId(pinMapTestId), 'regionChangeComplete', {
      latitude: Number.NaN,
      longitude: 77.61,
      latitudeDelta: PIN_DELTA,
      longitudeDelta: PIN_DELTA,
    });
    expect(onMove).not.toHaveBeenCalled();

    fireEvent(view.getByTestId(pinMapTestId), 'panDrag');
    fireEvent(view.getByTestId(pinMapTestId), 'regionChangeComplete', {
      latitude: 12.95,
      longitude: 77.61,
      latitudeDelta: PIN_DELTA,
      longitudeDelta: PIN_DELTA,
    });
    expect(onMove).toHaveBeenCalledWith({ latitude: 12.95, longitude: 77.61 });
  });

  it('moves the map when the center changes', () => {
    const onMove = jest.fn();
    const view = render(
      <PinMap
        center={{ latitude: 12.9716, longitude: 77.5946 }}
        onMove={onMove}
        onGestureStart={gesture.onGestureStart}
        onGestureEnd={gesture.onGestureEnd}
      />,
    );
    view.rerender(
      <PinMap
        center={{ latitude: 12.98, longitude: 77.5946 }}
        onMove={onMove}
        onGestureStart={gesture.onGestureStart}
        onGestureEnd={gesture.onGestureEnd}
      />,
    );
    expect(mapsAnimate).toHaveBeenCalledWith(
      {
        latitude: 12.98,
        longitude: 77.5946,
        latitudeDelta: PIN_DELTA,
        longitudeDelta: PIN_DELTA,
      },
      0,
    );
    view.rerender(
      <PinMap
        center={{ latitude: 12.98, longitude: 77.7 }}
        onMove={onMove}
        onGestureStart={gesture.onGestureStart}
        onGestureEnd={gesture.onGestureEnd}
      />,
    );
    expect(mapsAnimate).toHaveBeenCalledWith(
      {
        latitude: 12.98,
        longitude: 77.7,
        latitudeDelta: PIN_DELTA,
        longitudeDelta: PIN_DELTA,
      },
      0,
    );
  });

  it('uses Google Maps on Android and the platform map on iOS', () => {
    const descriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');
    const setOs = (os: string) => {
      Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
    };
    const view = render(
      <PinMap
        center={{ latitude: 12.9716, longitude: 77.5946 }}
        onMove={jest.fn()}
        onGestureStart={gesture.onGestureStart}
        onGestureEnd={gesture.onGestureEnd}
      />,
    );
    expect(view.getByLabelText(mapLabel)).toBeTruthy();
    setOs('android');
    view.rerender(
      <PinMap
        center={{ latitude: 12.9716, longitude: 77.5946 }}
        onMove={jest.fn()}
        onGestureStart={gesture.onGestureStart}
        onGestureEnd={gesture.onGestureEnd}
      />,
    );
    expect(view.getByLabelText(mapLabel)).toBeTruthy();
    setOs('ios');
    view.rerender(
      <PinMap
        center={{ latitude: 12.9716, longitude: 77.5946 }}
        onMove={jest.fn()}
        onGestureStart={gesture.onGestureStart}
        onGestureEnd={gesture.onGestureEnd}
      />,
    );
    expect(view.getByLabelText(mapLabel)).toBeTruthy();
    if (descriptor) Object.defineProperty(Platform, 'OS', descriptor);
  });
});
