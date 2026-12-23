import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@medmate/theme';

import { Text } from '../text/Text';
import { useTheme } from '../theme/theme';

export function Sheet({
  visible,
  title,
  children,
  onClose,
}: {
  visible: boolean;
  title: string;
  children?: ReactNode;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { semantic } = useTheme();
  if (!visible) return null;

  return (
    <View
      className="absolute inset-0 justify-end"
      style={{ backgroundColor: semantic.scrim }}
      accessibilityViewIsModal
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss sheet" onPress={onClose} />
      <View
        className="p-lg rounded-t-xl"
        style={{
          backgroundColor: semantic.surface,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
        }}
      >
        <Text variant="title3">{title}</Text>
        {children}
      </View>
    </View>
  );
}
