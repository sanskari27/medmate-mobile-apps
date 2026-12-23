import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable as NativePressable,
  type PressableProps,
  type StyleProp,
  type View,
  type ViewStyle,
} from 'react-native';

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);

const MotionContext = createContext(false);

/** Turns motion on for an app, unless the phone asks for less of it. Without this, nothing moves. */
export function MotionProvider({ children }: { children?: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const follow = (reduced: boolean) => setOn(!reduced);
    void AccessibilityInfo.isReduceMotionEnabled().then(follow);
    const watch = AccessibilityInfo.addEventListener('reduceMotionChanged', follow);
    return () => watch.remove();
  }, []);
  return <MotionContext.Provider value={on}>{children}</MotionContext.Provider>;
}

export function useMotion(): boolean {
  return useContext(MotionContext);
}

/** A touchable that sinks a little while it is held. */
export function Pressable({
  style,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  ref?: RefObject<View | null>;
}) {
  const motion = useMotion();
  const [held, setHeld] = useState(false);
  return (
    <NativePressable
      {...rest}
      onPressIn={(event) => {
        setHeld(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setHeld(false);
        onPressOut?.(event);
      }}
      style={held && motion ? [style, { transform: [{ scale: 0.98 }] }] : style}
    />
  );
}

/** Fades in while moving up into place, once, when it first appears. */
export function Rise({ style, children }: { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const motion = useMotion();
  const left = useRef(new Animated.Value(motion ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(left, {
      toValue: 0,
      duration: 320,
      easing: ease,
      useNativeDriver: true,
    }).start();
  }, [left]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: left.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ translateY: Animated.multiply(left, 16) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Jumps larger and settles whenever `value` changes. */
export function Bump({
  value,
  onMount = false,
  children,
}: {
  value: number | string;
  onMount?: boolean;
  children?: ReactNode;
}) {
  const motion = useMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const last = useRef(onMount ? null : value);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    if (!motion) return;
    scale.setValue(1.28);
    Animated.timing(scale, {
      toValue: 1,
      duration: 260,
      easing: ease,
      useNativeDriver: true,
    }).start();
  }, [motion, scale, value]);
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}

/** An idle screen should stop drawing, so a loop comes to rest after this long. */
const loopMs = 30000;

/** Runs from 0 to 1 and back while `running` holds. */
function useSwing(halfMs: number, running: boolean): Animated.Value {
  const motion = useMotion();
  const swing = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!motion || !running) return undefined;
    const leg = (toValue: number) =>
      Animated.timing(swing, {
        toValue,
        duration: halfMs,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([leg(1), leg(0)]), {
      iterations: Math.round(loopMs / (halfMs * 2)),
    });
    loop.start();
    return () => loop.stop();
  }, [halfMs, motion, running, swing]);
  return swing;
}

/** Breathes between full and half strength. For placeholders while something loads. */
export function Pulse({ children }: { children?: ReactNode }) {
  const swing = useSwing(650, true);
  return (
    <Animated.View
      style={{ opacity: swing.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }) }}
    >
      {children}
    </Animated.View>
  );
}

/** Drifts up and down by `by` points. Set `running` to false while it is out of sight. */
export function Float({
  by,
  running,
  children,
}: {
  by: number;
  running: boolean;
  children?: ReactNode;
}) {
  const swing = useSwing(3000, running);
  return (
    <Animated.View style={{ transform: [{ translateY: Animated.multiply(swing, by) }] }}>
      {children}
    </Animated.View>
  );
}
