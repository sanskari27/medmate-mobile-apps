import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import {
  canShowMonth,
  dayChoiceLabel,
  formatBirthday,
  isFutureDay,
  localToday,
  monthCells,
  monthNames,
  parseIso,
  shiftMonth,
  toIso,
  type CalendarDay,
} from '../../utils/birthday';
import {
  chooseDate,
  closeBirthday,
  nextMonth,
  nextYear,
  previousMonth,
  previousYear,
  weekLetters,
} from '../../utils/copy';
import { styles } from './BirthdayField.styles';

export type BirthdayFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  today?: string;
};

export function BirthdayField({
  label,
  value,
  onChange,
  today = localToday(),
}: BirthdayFieldProps) {
  const [open, setOpen] = useState(false);
  const shown = formatBirthday(value);
  const selected = parseIso(value);

  return (
    <View style={styles.field}>
      <Text variant="caption">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={styles.control}
      >
        <View style={styles.mark}>
          <Icon name="clock" size={16} color={brand.green700} />
        </View>
        <Text
          variant="filterLabel"
          color={shown ? semantic.text : semantic.textFaint}
          style={styles.value}
          numberOfLines={1}
        >
          {shown ?? chooseDate}
        </Text>
        <Icon name="chev-d" size={16} color={semantic.textMuted} />
      </Pressable>
      {open ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <View style={styles.scrim}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={closeBirthday}
              onPress={() => setOpen(false)}
              style={StyleSheet.absoluteFill}
            />
            <BirthdayCalendar
              start={selected ?? parseIso(today) ?? { year: 1900, month: 1, day: 1 }}
              selected={selected}
              today={today}
              onSelect={(day) => {
                onChange(toIso(day));
                setOpen(false);
              }}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

function BirthdayCalendar({
  start,
  selected,
  today,
  onSelect,
}: {
  start: CalendarDay;
  selected: CalendarDay | null;
  today: string;
  onSelect: (day: CalendarDay) => void;
}) {
  const [cursor, setCursor] = useState({ year: start.year, month: start.month });
  const cells = monthCells(cursor.year, cursor.month);
  const rows = chunk(cells, 7);

  function move(delta: number) {
    const next = shiftMonth(cursor.year, cursor.month, delta);
    if (!canShowMonth(next.year, next.month, today)) return;
    setCursor(next);
  }

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <Step
          label={previousYear}
          enabled={canShowMonth(
            shiftMonth(cursor.year, cursor.month, -12).year,
            shiftMonth(cursor.year, cursor.month, -12).month,
            today,
          )}
          onPress={() => move(-12)}
        />
        <Step
          label={previousMonth}
          enabled={canShowMonth(
            shiftMonth(cursor.year, cursor.month, -1).year,
            shiftMonth(cursor.year, cursor.month, -1).month,
            today,
          )}
          onPress={() => move(-1)}
        />
        <Text variant="resultName" style={styles.month}>
          {`${monthNames[cursor.month - 1]} ${cursor.year}`}
        </Text>
        <Step
          label={nextMonth}
          enabled={canShowMonth(
            shiftMonth(cursor.year, cursor.month, 1).year,
            shiftMonth(cursor.year, cursor.month, 1).month,
            today,
          )}
          onPress={() => move(1)}
        />
        <Step
          label={nextYear}
          enabled={canShowMonth(
            shiftMonth(cursor.year, cursor.month, 12).year,
            shiftMonth(cursor.year, cursor.month, 12).month,
            today,
          )}
          onPress={() => move(12)}
        />
      </View>
      <View style={styles.week}>
        {weekLetters.map((letter, index) => (
          <Text
            key={`${letter}${index}`}
            variant="caption"
            color={semantic.textMuted}
            style={styles.weekName}
          >
            {letter}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((day, index) => {
              if (day === null)
                return <View key={`blank-${rowIndex}-${index}`} style={styles.day} />;
              const date = { year: cursor.year, month: cursor.month, day };
              const future = isFutureDay(date, today);
              const on = selected !== null && toIso(selected) === toIso(date);
              const current = toIso(date) === today;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={dayChoiceLabel(date)}
                  accessibilityState={{ disabled: future, selected: on }}
                  disabled={future}
                  onPress={() => onSelect(date)}
                  style={[
                    styles.day,
                    on ? styles.dayOn : null,
                    current && !on ? styles.dayToday : null,
                  ]}
                >
                  <Text
                    variant="button"
                    color={on ? semantic.textOnBrand : future ? semantic.textFaint : semantic.text}
                  >
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

function Step({
  label,
  enabled,
  onPress,
}: {
  label: string;
  enabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      onPress={onPress}
      style={[styles.step, enabled ? null : styles.stepOff]}
    >
      <Icon
        name={label.startsWith('Previous') ? 'chev-l' : 'chev-r'}
        size={16}
        color={brand.green700}
      />
    </Pressable>
  );
}

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size)
    rows.push(items.slice(index, index + size));
  return rows;
}
