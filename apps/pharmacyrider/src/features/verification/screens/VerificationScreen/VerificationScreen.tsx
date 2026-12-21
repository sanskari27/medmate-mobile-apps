import { Icon, Text } from '@medmate/base-components';
import { brand, gold, mint, semantic, spacing } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { defaultChecks, type VerificationCheck } from '../../utils/checks';
import {
  joiningBonusBody,
  joiningBonusTitle,
  verificationBody,
  verificationTitle,
} from '../../utils/copy';
import { verificationStyles as styles } from './VerificationScreen.styles';

export type VerificationScreenProps = {
  checks?: readonly VerificationCheck[];
};

export function VerificationScreen({ checks = defaultChecks }: VerificationScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} translucent />
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
          <View style={styles.clock}>
            <Icon name="clock" size={28} color={brand.forest} />
          </View>
          <View style={styles.heading}>
            <Text variant="title1" color={semantic.textOnBrand} accessibilityRole="header">
              {verificationTitle}
            </Text>
            <Text variant="subheadline" color={mint[200]}>
              {verificationBody}
            </Text>
          </View>
        </View>
        <View style={styles.body}>
          <View style={styles.card}>
            {checks.map((check) => (
              <CheckRow key={check.id} check={check} />
            ))}
          </View>
          <View style={styles.bonus}>
            <Icon name="gift" size={22} color={brand.gold} />
            <View style={styles.bonusCopy}>
              <Text variant="subheadlineEmphasized" color={gold.ink}>
                {joiningBonusTitle}
              </Text>
              <Text variant="footnote" color={semantic.textSecondary}>
                {joiningBonusBody}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}

function CheckRow({ check }: { check: VerificationCheck }) {
  const done = check.status === 'done';
  return (
    <View style={styles.row} accessible accessibilityLabel={`${check.title}. ${check.detail}`}>
      <View style={[styles.mark, done ? styles.markDone : styles.markWait]}>
        <Icon
          name={done ? 'check' : 'clock'}
          size={16}
          color={done ? semantic.textOnBrand : brand.forest}
        />
      </View>
      <View style={styles.copy}>
        <Text variant="callout">{check.title}</Text>
        <Text variant="footnote" color={semantic.textMuted}>
          {check.detail}
        </Text>
      </View>
    </View>
  );
}
