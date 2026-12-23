import { Pressable, View } from 'react-native';
import { spacing } from '@medmate/theme';

import { Icon } from '../icon/Icon';
import { Text } from '../text/Text';
import { useTheme } from '../theme/theme';

export function SectionHeader({
  title,
  accent,
  actionLabel,
  actionHint = actionLabel,
  onAction,
}: {
  title: string;
  /** Words after the title, in green. */
  accent?: string;
  actionLabel?: string;
  /** What the action says to a screen reader, when the label alone is not enough. */
  actionHint?: string;
  onAction?: () => void;
}) {
  const { semantic } = useTheme();
  return (
    <View className="gap-sm flex-row items-center">
      <Text variant="sectionTitle" className="flex-1">
        {title}
        {accent ? (
          <>
            {' '}
            <Text variant="sectionTitle" color={semantic.textAccent}>
              {accent}
            </Text>
          </>
        ) : null}
      </Text>
      {actionLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionHint}
          hitSlop={spacing.md}
          onPress={onAction}
          className="gap-xxs flex-row items-center"
        >
          <Text variant="controlSmall" color={semantic.textAccentStrong}>
            {actionLabel}
          </Text>
          <Icon name="chev-r" size={14} color={semantic.textAccentStrong} />
        </Pressable>
      ) : null}
    </View>
  );
}
