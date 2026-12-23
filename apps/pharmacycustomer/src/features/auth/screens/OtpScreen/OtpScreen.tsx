import { useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Gradient, Icon, Text, useTheme, Pressable } from '@medmate/base-components';
import { brand, gold, spacing } from '@medmate/theme';

import { OTP_LENGTH, OTP_RESEND_SECONDS, OTP_TTL_SECONDS } from '../../../../constants/auth';
import { useVerifyOtp } from '../../hooks/useVerifyOtp';
import { otpHeadingAccent, otpHeadingLead, otpSafety, otpSubheading } from '../../utils/copy';
import { useOtpScreenStyles } from './OtpScreen.styles';
import { KeyboardLift } from '../../../../shared/components/KeyboardLift/KeyboardLift';

export type OtpScreenProps = {
  onChangeNumber: () => void;
};

export function OtpScreen({ onChangeNumber }: OtpScreenProps) {
  const styles = useOtpScreenStyles();
  const { semantic } = useTheme();
  const insets = useSafeAreaInsets();
  const otp = useVerifyOtp();
  const scroll = useRef<ScrollView>(null);
  const [attempt, setAttempt] = useState(0);
  const elapsed = useOtpElapsed(attempt);
  const expiresIn = Math.max(0, OTP_TTL_SECONDS - elapsed);
  const resendIn = Math.max(0, OTP_RESEND_SECONDS - elapsed);
  const resendLocked = resendIn > 0 || otp.busy;

  // On a short phone the keyboard leaves no room for the header, so keep the button in view.
  const showButton = () => scroll.current?.scrollToEnd();

  const onResend = () => {
    if (resendLocked) return;
    otp.resend();
    setAttempt((value) => value + 1);
  };

  return (
    <KeyboardLift style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        ref={scroll}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        onLayout={showButton}
        onContentSizeChange={showButton}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
      >
        <Gradient token="brand" radius={0} style={[styles.header, { paddingTop: insets.top }]}>
          <View style={styles.nav}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={onChangeNumber}
              style={styles.back}
            >
              <Icon name="arrow-left" size={24} color={semantic.textOnBrand} />
            </Pressable>
          </View>
          <View style={styles.mark}>
            <View style={styles.bubble}>
              <Icon name="chat" size={28} color={gold[100]} />
            </View>
            <View style={styles.badge}>
              <Icon name="shield" size={14} color={semantic.textOnGold} />
            </View>
          </View>
          <Text variant="title2" style={styles.title}>
            <Text variant="title2" color={semantic.textOnBrand}>
              {otpHeadingLead}{' '}
            </Text>
            <Text variant="title2" color={brand.gold}>
              {otpHeadingAccent}
            </Text>
          </Text>
          <Text variant="subheadline" color={semantic.textOnBrand}>
            {otpSubheading(otp.phoneLabel)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Wrong number? Change it"
            onPress={onChangeNumber}
            style={styles.change}
          >
            <Icon name="edit" size={14} color={brand.gold} />
            <Text variant="footnoteEmphasized" color={brand.gold}>
              Wrong number? Change it
            </Text>
          </Pressable>
        </Gradient>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.codeWrap}>
            <View
              style={styles.boxes}
              pointerEvents="none"
              importantForAccessibility="no-hide-descendants"
            >
              {Array.from({ length: OTP_LENGTH }, (_, index) => {
                const digit = otp.code[index] ?? '';
                const active = index === otp.code.length;
                return (
                  <View
                    key={index}
                    style={[
                      styles.box,
                      digit ? styles.boxFilled : null,
                      active ? styles.boxActive : null,
                    ]}
                  >
                    {digit ? (
                      <Text variant="title2" color={brand.gold}>
                        {digit}
                      </Text>
                    ) : null}
                    {active ? <View style={styles.caret} /> : null}
                  </View>
                );
              })}
            </View>
            <TextInput
              value={otp.code}
              onChangeText={otp.setCode}
              keyboardType="number-pad"
              inputMode="numeric"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              importantForAutofill="yes"
              autoCorrect={false}
              spellCheck={false}
              caretHidden
              style={styles.hiddenInput}
              accessibilityLabel="Verification code"
              autoFocus
            />
          </View>
          {otp.error ? (
            <Text variant="footnote" color={semantic.danger}>
              {otp.error}
            </Text>
          ) : null}
          <Text variant="footnote" color={semantic.textMuted} style={styles.meta}>
            {expiresIn > 0 ? (
              <>
                Code expires in{' '}
                <Text variant="footnoteEmphasized" color={semantic.textAccent}>
                  {formatClock(expiresIn)}
                </Text>
                {' · '}
              </>
            ) : (
              'Code expired · '
            )}
            {"Didn't get it? "}
            <Text
              variant="footnoteEmphasized"
              color={resendIn > 0 ? semantic.textMuted : semantic.textAccent}
              accessibilityRole="button"
              accessibilityLabel="Resend code"
              accessibilityState={{ disabled: resendLocked }}
              onPress={onResend}
            >
              {resendIn > 0 ? `Resend in ${formatClock(resendIn)}` : 'Resend'}
            </Text>
          </Text>
          <Button
            label="Verify and continue"
            tone={otp.ready && !otp.busy ? 'filled' : 'muted'}
            size="large"
            disabled={!otp.ready || otp.busy}
            onPress={otp.submit}
            style={styles.submit}
          />
          <View style={styles.safety}>
            <Icon name="shield" size={18} color={semantic.textAccent} style={styles.safetyIcon} />
            <Text variant="footnote" color={semantic.textSecondary} style={styles.safetyCopy}>
              {otpSafety}
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardLift>
  );
}

function useOtpElapsed(attempt: number): number {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    setElapsed(0);
    const started = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [attempt]);

  return elapsed;
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
