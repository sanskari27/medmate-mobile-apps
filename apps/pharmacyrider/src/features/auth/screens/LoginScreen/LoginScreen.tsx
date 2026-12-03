import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text } from '@medmate/base-components';
import { brand, mint, semantic, spacing } from '@medmate/theme';

import { RiderArt } from '../../components/RiderArt/RiderArt';
import { phoneFieldError } from '../../schemas/phone.schema';
import {
  codeNotice,
  getCodeLabel,
  languageLabel,
  phoneHint,
  phoneLabel,
  riderBenefits,
  riderBody,
  riderEyebrow,
  riderHeadingLead,
  riderHeadingRest,
  signInHeading,
  type RiderBenefit,
} from '../../utils/copy';
import { formatNational, isIndianMobile, nationalDigits } from '../../utils/phone';
import { loginScreenStyles as styles } from './LoginScreen.styles';

function Globe() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" accessible={false}>
      <Circle cx="12" cy="12" r="9" stroke={semantic.textOnBrand} strokeWidth={1.8} fill="none" />
      <Path
        d="M3 12h18M12 3c2.8 2.6 4.2 6 4.2 9s-1.4 6.4-4.2 9c-2.8-2.6-4.2-6-4.2-9S9.2 5.6 12 3z"
        stroke={semantic.textOnBrand}
        strokeWidth={1.8}
        fill="none"
      />
    </Svg>
  );
}

function BenefitMark({ icon }: { icon: RiderBenefit['icon'] }) {
  if (icon === 'rupee') {
    return (
      <Text variant="headline" color={brand.gold}>
        ₹
      </Text>
    );
  }
  return <Icon name={icon} size={18} color={brand.gold} />;
}

function BenefitRow({ benefit }: { benefit: RiderBenefit }) {
  return (
    <View style={styles.benefit}>
      <View style={styles.badge}>
        <BenefitMark icon={benefit.icon} />
      </View>
      <View style={styles.benefitCopy}>
        <Text variant="headline" color={semantic.textOnBrand}>
          {benefit.title}
        </Text>
        <Text variant="footnote" color={mint[200]}>
          {benefit.body}
        </Text>
      </View>
    </View>
  );
}

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [requested, setRequested] = useState(false);
  const [language, setLanguage] = useState(languageLabel);
  const valid = isIndianMobile(phone);
  const message = phoneFieldError(phone);

  const changePhone = (value: string) => {
    setPhone(nationalDigits(value));
    setRequested(false);
  };

  const submit = () => {
    if (!valid) return;
    setRequested(true);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + spacing.md }]}>
          <View style={styles.topRow}>
            <Text variant="wordmark" color={semantic.textOnBrand} accessibilityRole="header">
              Med
              <Text variant="wordmark" color={brand.gold}>
                Mate
              </Text>
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={language}
              onPress={() => setLanguage(languageLabel)}
              style={styles.language}
            >
              <Globe />
              <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
                {language}
              </Text>
            </Pressable>
          </View>
          <View style={styles.heading}>
            <Text variant="eyebrow" color={brand.gold}>
              {riderEyebrow}
            </Text>
            <Text variant="largeTitle" color={semantic.textOnBrand} style={styles.headingLine}>
              {riderHeadingLead}
            </Text>
            <Text variant="largeTitle" color={semantic.textOnBrand} style={styles.headingLine}>
              {riderHeadingRest}
            </Text>
          </View>
          <Text variant="subheadline" color={mint[200]}>
            {riderBody}
          </Text>
          <View style={styles.benefits}>
            {riderBenefits.map((benefit) => (
              <BenefitRow key={benefit.title} benefit={benefit} />
            ))}
          </View>
          <RiderArt />
        </View>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <Text variant="title2">{signInHeading}</Text>
          <View style={styles.field}>
            <Text variant="subheadlineEmphasized">{phoneLabel}</Text>
            <View style={[styles.fieldBox, valid ? styles.fieldBoxValid : null]}>
              <Text variant="subheadline">+91</Text>
              <View style={styles.rule} />
              <TextInput
                value={formatNational(phone)}
                onChangeText={changePhone}
                onSubmitEditing={submit}
                keyboardType="phone-pad"
                placeholder="98450 12345"
                placeholderTextColor={semantic.textFaint}
                style={styles.input}
                accessibilityLabel={phoneLabel}
              />
            </View>
            {message ? (
              <Text variant="caption1" color={semantic.danger}>
                {message}
              </Text>
            ) : null}
          </View>
          <Text variant="footnote" color={semantic.textMuted}>
            {phoneHint}
          </Text>
          {requested ? (
            <Text variant="caption1" color={brand.green}>
              {codeNotice(formatNational(phone))}
            </Text>
          ) : null}
          <Button
            label={getCodeLabel}
            tone="filled"
            size="large"
            chevron
            disabled={!valid}
            onPress={submit}
            style={styles.submit}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
