import { forwardRef, useImperativeHandle, type ComponentProps, type Ref } from 'react';
import { View } from 'react-native';

export const PROVIDER_GOOGLE = 'google';

type MapHandle = {
  animateToRegion: (region: object, duration?: number) => void;
};

type MapViewProps = {
  testID?: string;
  region?: object;
  provider?: string;
};

export const MapView = forwardRef(function MapView(props: MapViewProps, ref: Ref<MapHandle>) {
  useImperativeHandle(ref, () => ({ animateToRegion: () => undefined }));
  const viewProps = {
    testID: props.testID,
    region: props.region,
    provider: props.provider,
  } as ComponentProps<typeof View>;
  return <View {...viewProps} />;
});

export function Marker(_props: { coordinate?: object; pinColor?: string }) {
  return null;
}

export function Polyline(_props: {
  coordinates?: object;
  strokeColor?: string;
  strokeWidth?: number;
}) {
  return null;
}

export default MapView;
