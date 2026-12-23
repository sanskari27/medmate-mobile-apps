import { StyleSheet } from 'react-native';
import { Text } from '@medmate/base-components';
import { semantic, spacing } from '@medmate/theme';

import { ScreenHeader } from '../../../../shared/components/ScreenHeader/ScreenHeader';
import { backLabel } from '../../utils/copy';

export function FlowHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
}) {
  return (
    <ScreenHeader title={title} backLabel={backLabel} onBack={onBack}>
      {subtitle ? (
        <Text variant="footnote" color={semantic.textOnBrand} style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
    </ScreenHeader>
  );
}

const styles = StyleSheet.create({
  subtitle: { paddingHorizontal: spacing.lg },
});
