import { ScrollView, View } from 'react-native';
import { Button, Icon, Text, useTheme } from '@medmate/base-components';

import {
  notDeliveringAction,
  notDeliveringNote,
  notDeliveringTitle,
  pausedNote,
  pausedTitle,
} from '../../utils/copy';
import { useNotDeliveringStyles } from './NotDelivering.styles';

export type NotDeliveringProps = {
  /** Pharmacies are nearby, but none takes online orders right now. */
  paused: boolean;
  onChangeAddress: () => void;
};

export function NotDelivering({ paused, onChangeAddress }: NotDeliveringProps) {
  const styles = useNotDeliveringStyles();
  const { semantic } = useTheme();
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} bounces={false}>
      <View style={styles.mark}>
        <Icon name="store" size={28} color={semantic.textBrand} />
      </View>
      <Text variant="title3" accessibilityRole="header" style={styles.copy}>
        {paused ? pausedTitle : notDeliveringTitle}
      </Text>
      <Text variant="body" color={semantic.textMuted} style={styles.copy}>
        {paused ? pausedNote : notDeliveringNote}
      </Text>
      <Button label={notDeliveringAction} tone="filled" size="large" onPress={onChangeAddress} />
    </ScrollView>
  );
}
