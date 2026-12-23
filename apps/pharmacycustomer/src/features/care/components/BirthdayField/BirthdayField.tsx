import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from '@medmate/base-components';

import {
  canShowMonth,
  dayBlocked,
  dayChoiceLabel,
  decadeAllowed,
  decadeLabel,
  decadeStart,
  decadeYears,
  earliestBirthday,
  formatBirthday,
  localToday,
  monthCells,
  monthInYear,
  monthNames,
  parseIso,
  shiftMonth,
  toIso,
  yearAllowed,
  type CalendarDay,
} from '../../utils/birthday';
import {
  chooseDate,
  chooseYear,
  closeBirthday,
  nextDecade,
  nextMonth,
  nextYear,
  previousDecade,
  previousMonth,
  previousYear,
  showCalendar,
  weekLetters,
  yearChoiceLabel,
} from '../../utils/copy';
import { useBirthdayStyles } from './BirthdayField.styles';

export type BirthdayFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  shown?: string | null;
  today?: string;
  minimum?: string | null;
  maximum?: string | null;
};

export function BirthdayField({
  label,
  value,
  onChange,
  error,
  shown,
  today = localToday(),
  minimum = earliestBirthday,
  maximum = today,
}: BirthdayFieldProps) {
  const styles = useBirthdayStyles();
  const { semantic } = useTheme();
  const [open, setOpen] = useState(false);
  const display = shown === undefined ? formatBirthday(value) : shown;
  const selected = parseIso(value);

  return (
    <View style={styles.field}>
      <Text variant="caption">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.control, error ? styles.controlError : null]}
      >
        <View style={styles.mark}>
          <Icon name="clock" size={16} color={semantic.textAccentStrong} />
        </View>
        <Text
          variant="filterLabel"
          color={display ? semantic.text : semantic.textFaint}
          style={styles.value}
          numberOfLines={1}
        >
          {display ?? chooseDate}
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
              accessibilityLabel={closeBirthday}
              onPress={() => setOpen(false)}
              style={StyleSheet.absoluteFill}
            />
            <BirthdayCalendar
              start={selected ?? parseIso(today) ?? { year: 1900, month: 1, day: 1 }}
              selected={selected}
              today={today}
              minimum={minimum}
              maximum={maximum}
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
  minimum,
  maximum,
  onSelect,
}: {
  start: CalendarDay;
  selected: CalendarDay | null;
  today: string;
  minimum: string | null;
  maximum: string | null;
  onSelect: (day: CalendarDay) => void;
}) {
  const styles = useBirthdayStyles();
  const { semantic } = useTheme();
  const [cursor, setCursor] = useState({ year: start.year, month: start.month });
  const [pickingYear, setPickingYear] = useState(false);
  const [decade, setDecade] = useState(() => decadeStart(start.year));
  const cells = monthCells(cursor.year, cursor.month);
  const rows = chunk(cells, 7);
  const years = chunk(decadeYears(decade), 3);
  const todayYear = parseIso(today)?.year;

  function move(delta: number) {
    const next = shiftMonth(cursor.year, cursor.month, delta);
    if (!canShowMonth(next.year, next.month, minimum, maximum)) return;
    setCursor(next);
  }

  function openYears() {
    setDecade(decadeStart(cursor.year));
    setPickingYear(!pickingYear);
  }

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        {pickingYear ? (
          <Step
            label={previousDecade}
            square
            enabled={decadeAllowed(decade - 10, minimum, maximum)}
            onPress={() => {
              if (decadeAllowed(decade - 10, minimum, maximum)) setDecade(decade - 10);
            }}
          />
        ) : (
          <>
            <Step
              label={previousYear}
              enabled={canShowMonth(
                shiftMonth(cursor.year, cursor.month, -12).year,
                shiftMonth(cursor.year, cursor.month, -12).month,
                minimum,
                maximum,
              )}
              onPress={() => move(-12)}
            />
            <Step
              label={previousMonth}
              enabled={canShowMonth(
                shiftMonth(cursor.year, cursor.month, -1).year,
                shiftMonth(cursor.year, cursor.month, -1).month,
                minimum,
                maximum,
              )}
              onPress={() => move(-1)}
            />
          </>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={pickingYear ? showCalendar : chooseYear}
          onPress={openYears}
          style={styles.month}
        >
          <View style={styles.monthChip}>
            <Text variant="resultName">
              {pickingYear ? decadeLabel(decade) : `${monthNames[cursor.month - 1]} ${cursor.year}`}
            </Text>
            <Icon name="chev-d" size={16} color={semantic.textAccentStrong} />
          </View>
        </Pressable>
        {pickingYear ? (
          <Step
            label={nextDecade}
            square
            enabled={decadeAllowed(decade + 10, minimum, maximum)}
            onPress={() => {
              if (decadeAllowed(decade + 10, minimum, maximum)) setDecade(decade + 10);
            }}
          />
        ) : (
          <>
            <Step
              label={nextMonth}
              enabled={canShowMonth(
                shiftMonth(cursor.year, cursor.month, 1).year,
                shiftMonth(cursor.year, cursor.month, 1).month,
                minimum,
                maximum,
              )}
              onPress={() => move(1)}
            />
            <Step
              label={nextYear}
              enabled={canShowMonth(
                shiftMonth(cursor.year, cursor.month, 12).year,
                shiftMonth(cursor.year, cursor.month, 12).month,
                minimum,
                maximum,
              )}
              onPress={() => move(12)}
            />
          </>
        )}
      </View>
      {pickingYear ? (
        <View style={styles.years}>
          {years.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.yearRow}>
              {row.map((year) => {
                const on = year === cursor.year;
                const allowed = yearAllowed(year, minimum, maximum);
                const current = year === todayYear;
                return (
                  <Pressable
                    key={year}
                    accessibilityRole="button"
                    accessibilityLabel={yearChoiceLabel(year)}
                    accessibilityState={{ disabled: !allowed, selected: on }}
                    disabled={!allowed}
                    onPress={() => {
                      setCursor({
                        year,
                        month: monthInYear(year, cursor.month, minimum, maximum),
                      });
                      setPickingYear(false);
                    }}
                    style={[
                      styles.year,
                      on ? styles.yearOn : null,
                      current && !on ? styles.yearNow : null,
                      allowed ? null : styles.yearOff,
                    ]}
                  >
                    <Text
                      variant="button"
                      color={
                        on ? semantic.textOnBrand : allowed ? semantic.text : semantic.textFaint
                      }
                    >
                      {year}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ) : (
        <>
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
                  const blocked = dayBlocked(date, minimum, maximum);
                  const on = selected !== null && toIso(selected) === toIso(date);
                  const current = toIso(date) === today;
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="button"
                      accessibilityLabel={dayChoiceLabel(date)}
                      accessibilityState={{ disabled: blocked, selected: on }}
                      disabled={blocked}
                      onPress={() => onSelect(date)}
                      style={[
                        styles.day,
                        on ? styles.dayOn : null,
                        current && !on ? styles.dayToday : null,
                      ]}
                    >
                      <Text
                        variant="button"
                        color={
                          on ? semantic.textOnBrand : blocked ? semantic.textFaint : semantic.text
                        }
                      >
                        {day}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function Step({
  label,
  enabled,
  square = false,
  onPress,
}: {
  label: string;
  enabled: boolean;
  square?: boolean;
  onPress: () => void;
}) {
  const styles = useBirthdayStyles();
  const { semantic } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      onPress={onPress}
      style={[styles.step, square ? styles.stepSquare : null, enabled ? null : styles.stepOff]}
    >
      <Icon
        name={label.startsWith('Previous') ? 'chev-l' : 'chev-r'}
        size={16}
        color={semantic.textAccentStrong}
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
