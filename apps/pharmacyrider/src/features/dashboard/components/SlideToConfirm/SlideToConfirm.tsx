import { Icon, Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { useRef, useState } from 'react';
import { View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import { slideStyles as styles } from './SlideToConfirm.styles';
import { slideConfirmed, slideInset, slideKnob, slideOffset, slideTravel } from './slide';

const chevronFade = [0.58, 0.75, 0.92] as const;

export type SlideToConfirmProps = {
  label: string;
  busy?: boolean;
  enabled?: boolean;
  onConfirm: () => void;
};

/** Drag the knob to the end to confirm. Used for arrival, pickup, and later handoffs. */
export function SlideToConfirm({
  label,
  busy = false,
  enabled = true,
  onConfirm,
}: SlideToConfirmProps) {
  const travel = useRef(0);
  const origin = useRef(0);
  const offset = useRef(0);
  const busyRef = useRef(busy);
  const enabledRef = useRef(enabled);
  const [shown, setShown] = useState(0);
  busyRef.current = busy;
  enabledRef.current = enabled;
  const open = enabled && !busy;

  function place(pageX: number): void {
    const next = slideOffset(pageX, origin.current, travel.current);
    offset.current = next;
    setShown(next);
  }

  function grant(event: GestureResponderEvent): void {
    origin.current = event.nativeEvent.pageX - offset.current;
  }

  function move(event: GestureResponderEvent): void {
    place(event.nativeEvent.pageX);
  }

  function release(): void {
    if (enabledRef.current && !busyRef.current && slideConfirmed(offset.current, travel.current)) {
      onConfirm();
    }
    offset.current = 0;
    setShown(0);
  }

  function layout(event: LayoutChangeEvent): void {
    travel.current = slideTravel(event.nativeEvent.layout.width);
  }

  const ink = enabled ? semantic.textOnBrand : semantic.textFaint;

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !open }}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: travel.current ? Math.round((shown / travel.current) * 100) : 0,
      }}
      onLayout={layout}
      onStartShouldSetResponder={() => enabledRef.current && !busyRef.current}
      onStartShouldSetResponderCapture={() => enabledRef.current && !busyRef.current}
      onMoveShouldSetResponder={() => enabledRef.current && !busyRef.current}
      onMoveShouldSetResponderCapture={() => enabledRef.current && !busyRef.current}
      onResponderTerminationRequest={() => false}
      onResponderGrant={grant}
      onResponderMove={move}
      onResponderRelease={release}
      onResponderTerminate={release}
      style={[styles.track, enabled ? null : styles.trackLocked, busy ? styles.trackBusy : null]}
    >
      {enabled ? (
        <View style={[styles.lead, { width: slideInset + slideKnob + shown + spacing.xs }]} />
      ) : null}
      <View pointerEvents="none" style={styles.labelRow}>
        <Text color={ink} style={styles.label}>
          {label}
        </Text>
        <View style={styles.chevrons}>
          {chevronFade.map((opacity) => (
            <Icon
              key={opacity}
              name="chev-r"
              size={16}
              color={ink}
              style={[styles.chevron, { opacity: enabled ? opacity : 0.4 }]}
            />
          ))}
        </View>
      </View>
      <View pointerEvents="none" style={[styles.knob, { transform: [{ translateX: shown }] }]}>
        <Icon name="chev-r" size={26} color={brand.forest} />
      </View>
    </View>
  );
}
