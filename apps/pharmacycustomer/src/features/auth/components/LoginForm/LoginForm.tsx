import { Button, Icon, Text, useTheme } from '@medmate/base-components';
import { spacing } from '@medmate/theme';
import { useRef, type ReactNode } from 'react';
import { ScrollView, TextInput, View, type LayoutChangeEvent } from 'react-native';

import { formatNational } from '../../../../utils/phone';
import { phoneFieldError } from '../../schemas/phone.schema';
import { codeNotice } from '../../utils/copy';
import { useLoginFormStyles } from './LoginForm.styles';

export type LoginFormProps = {
  phone: string;
  error: string | null;
  busy: boolean;
  bottomInset?: number;
  /** Artwork above the sheet. It scrolls away when the keyboard needs the space. */
  header?: ReactNode;
  children?: ReactNode;
  onChangePhone: (value: string) => void;
  onSubmit: () => void;
};

export function LoginForm({
  phone,
  error,
  busy,
  bottomInset = 0,
  header,
  children,
  onChangePhone,
  onSubmit,
}: LoginFormProps) {
  const styles = useLoginFormStyles();
  const { semantic } = useTheme();
  const valid = phoneFieldError(phone) === null && phone.length === 10;
  const message = error ?? phoneFieldError(phone);
  const canSubmit = valid && !busy;
  const scroll = useRef<ScrollView>(null);
  const tallest = useRef(0);
  const squeezed = useRef(false);

  const showField = () => {
    if (squeezed.current) scroll.current?.scrollToEnd();
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    tallest.current = Math.max(tallest.current, height);
    squeezed.current = height < tallest.current;
    showField();
  };

  return (
    <View style={styles.form}>
      <ScrollView
        ref={scroll}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        onLayout={onLayout}
        onContentSizeChange={showField}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {header}
        <View style={styles.body}>
          {children}
          <View style={styles.field}>
            <Text variant="subheadlineEmphasized">Mobile number</Text>
            <View style={[styles.fieldBox, valid ? styles.fieldBoxValid : null]}>
              <Text variant="subheadline">+91</Text>
              <View style={styles.rule} />
              <TextInput
                value={formatNational(phone)}
                onChangeText={onChangePhone}
                keyboardType="phone-pad"
                placeholder="98450 12345"
                placeholderTextColor={semantic.textFaint}
                style={styles.input}
                accessibilityLabel="Mobile number"
              />
              {valid ? <Icon name="check" size={20} color={semantic.textAccent} /> : null}
            </View>
            {message ? (
              <Text variant="caption1" color={semantic.danger}>
                {message}
              </Text>
            ) : null}
          </View>

          {valid ? (
            <Text variant="caption1" color={semantic.textAccent}>
              {codeNotice(`+91 ${formatNational(phone)}`)}
            </Text>
          ) : null}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: bottomInset + spacing.lg }]}>
        <Button
          label="Get code"
          tone="filled"
          size="large"
          chevron
          disabled={!canSubmit}
          onPress={onSubmit}
          style={styles.submit}
        />
      </View>
    </View>
  );
}
