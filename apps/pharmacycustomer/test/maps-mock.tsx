import { forwardRef, useImperativeHandle, type ComponentProps, type Ref } from 'react';
import { View } from 'react-native';

export const PROVIDER_GOOGLE = 'google';

export const mapsAnimate = jest.fn();

type MapHandle = {
  animateToRegion: (region: object, duration?: number) => void;
};

type MapViewProps = {
  testID?: string;
  style?: ComponentProps<typeof View>['style'];
  onPanDrag?: () => void;
  onRegionChangeComplete?: (region: object) => void;
};

export function Marker(_props: { coordinate?: object; children?: unknown }) {
  return null;
}

export function Polyline(_props: { coordinates?: object; strokeColor?: string }) {
  return null;
}

export const MapView = forwardRef(function MapView(props: MapViewProps, ref: Ref<MapHandle>) {
  useImperativeHandle(ref, () => ({ animateToRegion: mapsAnimate }));
  const viewProps = {
    testID: props.testID,
    style: props.style,
    onPanDrag: props.onPanDrag,
    onRegionChangeComplete: props.onRegionChangeComplete,
  } as ComponentProps<typeof View>;
  return <View {...viewProps} />;
});

export default MapView;
