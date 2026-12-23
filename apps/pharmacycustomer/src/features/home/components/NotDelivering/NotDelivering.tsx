import { ScrollView, View } from 'react-native';
import { Button, Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import {
  notDeliveringAction,
  notDeliveringNote,
  notDeliveringTitle,
  pausedNote,
  pausedTitle,
} from '../../utils/copy';
import { notDeliveringStyles as styles } from './NotDelivering.styles';

export type NotDeliveringProps = {
  /** Pharmacies are nearby, but none takes online orders right now. */
  paused: boolean;
  onChangeAddress: () => void;
};

export function NotDelivering({ paused, onChangeAddress }: NotDeliveringProps) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} bounces={false}>
      <View style={styles.mark}>
        <Icon name="store" size={28} color={brand.forest} />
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
