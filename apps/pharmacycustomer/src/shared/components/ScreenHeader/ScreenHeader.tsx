import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gradient, Icon, Text, type IconName } from '@medmate/base-components';
import { brand, radii, semantic, spacing } from '@medmate/theme';

export type ScreenHeaderProps = {
  /** A title, or a control such as a search field that takes its place. */
  title?: ReactNode;
  backLabel: string;
  onBack?: () => void;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/** The round button on the green header. */
export function HeaderButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={spacing.xs}
      onPress={onPress}
      style={styles.button}
    >
      <Icon name={icon} size={20} color={semantic.textOnBrand} />
    </Pressable>
  );
}

/** The green top zone. The gradient sits behind, so a card may hang past the bottom edge, and starts under the status bar so it meets a pinned status fill without a seam. */
export function ScreenHeader({
  title,
  backLabel,
  onBack,
  action,
  style,
  children,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.zone, { paddingTop: insets.top + spacing.sm }, style]}>
      <View style={[styles.statusBar, { height: insets.top }]} />
      <Gradient token="brand" style={[styles.fill, { top: insets.top }]} />
      <View style={styles.bar}>
        {onBack ? <HeaderButton icon="chev-l" label={backLabel} onPress={onBack} /> : null}
        {typeof title === 'string' ? (
          <Text
            variant="headline"
            color={semantic.textOnBrand}
            accessibilityRole="header"
            numberOfLines={1}
            style={styles.title}
          >
            {title}
          </Text>
        ) : (
          <View style={styles.title}>{title}</View>
        )}
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  zone: { paddingBottom: spacing.xl, gap: spacing.sm },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: brand.forest },
  fill: {
    ...StyleSheet.absoluteFillObject,
    borderBottomLeftRadius: radii.huge,
    borderBottomRightRadius: radii.huge,
  },
  bar: {
    minHeight: spacing.giant,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  button: {
    width: spacing.huge,
    height: spacing.huge,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: { flex: 1 },
});
