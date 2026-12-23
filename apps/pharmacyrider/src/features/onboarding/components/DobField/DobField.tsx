import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import {
  cancelDateLabel,
  closeDateLabel,
  dayChoiceLabel,
  dayColumnLabel,
  dobPlaceholder,
  monthColumnLabel,
  setDateLabel,
  yearChoiceLabel,
  yearColumnLabel,
} from '../../utils/copy';
import {
  clampSelection,
  daysInMonth,
  formatPicked,
  isAfterToday,
  monthInFuture,
  monthNames,
  pickerStart,
  yearChoices,
  type DobSelection,
} from '../../utils/dob-picker';
import { dobFieldStyles as styles } from './DobField.styles';

export type DobFieldProps = {
  label: string;
  value: string;
  today: Date;
  error?: string;
  onChange: (value: string) => void;
};

export function DobField({ label, value, today, error, onChange }: DobFieldProps) {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<DobSelection>(() => pickerStart(value, today));
  const shown = value.length > 0;

  function show() {
    setSelection(pickerStart(value, today));
    setOpen(true);
  }

  function choose(next: DobSelection) {
    setSelection(clampSelection(next.year, next.month, next.day, today));
  }

  return (
    <View style={styles.field}>
      <Text variant="caption">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={show}
        style={[styles.control, error ? styles.controlError : null]}
      >
        <View style={styles.mark}>
          <Icon name="clock" size={16} color={brand.green} />
        </View>
        <Text
          variant="subheadline"
          color={shown ? semantic.text : semantic.textFaint}
          style={styles.value}
        >
          {shown ? value : dobPlaceholder}
        </Text>
        <Icon name="chev-d" size={16} color={semantic.textMuted} />
      </Pressable>
      {error ? (
        <Text variant="caption" color={semantic.danger}>
          {error}
        </Text>
      ) : null}
      {open ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <View style={styles.scrim}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={closeDateLabel}
              onPress={() => setOpen(false)}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.card}>
              <Text variant="headline">{label}</Text>
              <View style={styles.columns}>
                <Column title={yearColumnLabel}>
                  {yearChoices(today).map((year) => (
                    <Choice
                      key={year}
                      label={yearChoiceLabel(year)}
                      text={String(year)}
                      selected={selection.year === year}
                      onPress={() => choose({ ...selection, year })}
                    />
                  ))}
                </Column>
                <Column title={monthColumnLabel}>
                  {monthNames.map((name, index) => {
                    const month = index + 1;
                    return (
                      <Choice
                        key={name}
                        label={name}
                        text={name.slice(0, 3)}
                        selected={selection.month === month}
                        disabled={monthInFuture(selection.year, month, today)}
                        onPress={() => choose({ ...selection, month })}
                      />
                    );
                  })}
                </Column>
                <Column title={dayColumnLabel}>
                  {Array.from(
                    { length: daysInMonth(selection.year, selection.month) },
                    (_, index) => {
                      const day = index + 1;
                      return (
                        <Choice
                          key={day}
                          label={dayChoiceLabel(day)}
                          text={String(day)}
                          selected={selection.day === day}
                          disabled={isAfterToday(selection.year, selection.month, day, today)}
                          onPress={() => choose({ ...selection, day })}
                        />
                      );
                    },
                  )}
                </Column>
              </View>
              <View style={styles.actions}>
                <Button
                  label={cancelDateLabel}
                  tone="outline"
                  onPress={() => setOpen(false)}
                  style={styles.action}
                />
                <Button
                  label={setDateLabel}
                  tone="forest"
                  onPress={() => {
                    onChange(formatPicked(selection));
                    setOpen(false);
                  }}
                  style={styles.action}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.column}>
      <Text variant="caption1" color={semantic.textMuted} style={styles.columnTitle}>
        {title}
      </Text>
      <ScrollView showsVerticalScrollIndicator={false}>{children}</ScrollView>
    </View>
  );
}

function Choice({
  label,
  text,
  selected,
  disabled = false,
  onPress,
}: {
  label: string;
  text: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, selected ? styles.choiceOn : null]}
    >
      <Text
        variant="footnote"
        color={disabled ? semantic.textFaint : selected ? brand.green : semantic.text}
      >
        {text}
      </Text>
    </Pressable>
  );
}
