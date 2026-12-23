import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Icon,
  SegmentedControl,
  Text,
  TextField,
  useTheme,
  Pressable,
} from '@medmate/base-components';
import { mint, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { confirmSchedule, loadFamily, loadPrescription } from '../../store/care.slice';
import type { PrescriptionLine } from '../../types/care';
import { confirmLabel, issuedLabel, timePresets, toggleTime } from '../../utils/care';
import { ChoiceChip } from '../../components/ChoiceChip';
import {
  addTime,
  alreadyScheduled,
  asWritten,
  careFailed,
  careLoading,
  checkEachLine,
  courseStock,
  daysField,
  doseLabel,
  nothingStarts,
  prescriptionEmpty,
  remindersBar,
  rxTag,
  scheduleAccent,
  scheduleLead,
  timesEachDay,
  tryAgain,
  whoseMedicines,
} from '../../utils/copy';
import {
  changeLine,
  defaultMemberId,
  foodChoice,
  foodChoiceLabel,
  foodOptions,
  lineDraft,
  pairedLines,
  scheduleLines,
  selectedCount,
  type LineDraft,
} from '../../utils/forms';
import { CareHeader, CareScreen } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { useDosageStyles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function ScheduleFromPrescriptionScreen() {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<DashboardStackParamList, 'ScheduleFromPrescription'>>();
  const dispatch = useAppDispatch();
  const prescriptionId = route.params?.prescriptionId;
  const prescription = useAppSelector((state) => state.care.prescription);
  const status = useAppSelector((state) => state.care.prescriptionStatus);
  const family = useAppSelector((state) => state.care.family);
  const [drafts, setDrafts] = useState<LineDraft[] | null>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(loadPrescription(prescriptionId));
    void dispatch(loadFamily());
  }, [dispatch, prescriptionId]);

  useEffect(() => {
    if (!prescription || seen === prescription.id) return;
    setSeen(prescription.id);
    setDrafts(prescription.lines.map(lineDraft));
  }, [prescription, seen]);

  useEffect(() => {
    if (memberId !== null) return;
    const next = defaultMemberId(family);
    if (next) setMemberId(next);
  }, [family, memberId]);

  function update(lineId: string, change: (line: LineDraft) => LineDraft) {
    setDrafts((current) => changeLine(current, lineId, change));
  }

  async function confirm(lines: LineDraft[], personId: string, id: string) {
    const payload = scheduleLines(lines);
    if (!payload) {
      setError(careFailed);
      return;
    }
    const result = await dispatch(confirmSchedule({ id, memberId: personId, lines: payload }));
    if (confirmSchedule.fulfilled.match(result)) {
      navigation.navigate('Dosage', { memberId: personId });
      return;
    }
    setError(careFailed);
  }

  const ready = status === 'ready';
  const selected = selectedCount(drafts);
  const pairs = prescription && drafts ? pairedLines(prescription.lines, drafts) : [];

  return (
    <CareScreen>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + spacing.giant }]}
      >
        <CareHeader
          title={remindersBar}
          headline={scheduleLead}
          accent={scheduleAccent}
          subtitle={
            prescription ? issuedLabel(prescription.source, prescription.issuedOn) : undefined
          }
          onBack={() => leaveCare(navigation)}
        >
          {prescription ? (
            <Text variant="caption" color={mint[200]} style={styles.zonePad}>
              {checkEachLine}
            </Text>
          ) : null}
        </CareHeader>
        {status === 'failed' ? (
          <View style={styles.statusBlock}>
            <Text variant="body">{careFailed}</Text>
            <Button
              label={tryAgain}
              tone="outline"
              onPress={() => dispatch(loadPrescription(prescriptionId))}
            />
          </View>
        ) : null}
        {status === 'loading' || status === 'idle' ? (
          <Text variant="body" style={styles.status}>
            {careLoading}
          </Text>
        ) : null}
        {ready && prescription === null ? (
          <Text variant="body" style={styles.status}>
            {prescriptionEmpty}
          </Text>
        ) : null}
        {ready && prescription && drafts ? (
          <View>
            <View style={styles.overlap}>
              <View style={styles.raised}>
                <Text variant="resultName">{whoseMedicines}</Text>
                <View style={styles.chips}>
                  {family.map((person) => (
                    <ChoiceChip
                      key={person.id}
                      label={person.displayName}
                      selected={memberId === person.id}
                      onPress={() => setMemberId(person.id)}
                    />
                  ))}
                </View>
              </View>
            </View>
            <View style={styles.sheet}>
              {pairs.map(({ line, draft }) => (
                <LineCard
                  key={line.id}
                  line={line}
                  draft={draft}
                  onChange={(change) => update(line.id, change)}
                />
              ))}
              <View style={styles.infoLine}>
                <Icon name="shield" size={16} color={semantic.textSecondary} />
                <Text variant="caption" color={semantic.textSecondary} style={styles.noteCopy}>
                  {nothingStarts}
                </Text>
              </View>
              {error ? <Text variant="body">{error}</Text> : null}
              {memberId === null ? null : (
                <Button
                  label={confirmLabel(selected)}
                  tone="filled"
                  size="large"
                  onPress={() => void confirm(drafts, memberId, prescription.id)}
                  style={{ height: 48 }}
                />
              )}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </CareScreen>
  );
}

function LineCard({
  line,
  draft,
  onChange,
}: {
  line: PrescriptionLine;
  draft: LineDraft;
  onChange: (change: (line: LineDraft) => LineDraft) => void;
}) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  return (
    <View style={[styles.card, draft.selected ? styles.cardOn : null]}>
      <View style={styles.lineHead}>
        <View style={styles.photo}>
          <Icon name="pill" size={18} color={semantic.textAccent} />
        </View>
        <View style={styles.doseCopy}>
          <View style={styles.nameRow}>
            <Text variant="filterLabel" numberOfLines={1}>
              {line.name}
            </Text>
            {line.rx ? (
              <View style={[styles.weekTag, { backgroundColor: semantic.dangerMuted }]}>
                <Text variant="tag" color={semantic.danger}>
                  {rxTag}
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="resultSub" color={semantic.textMuted}>
            {line.scheduled ? alreadyScheduled : asWritten}
          </Text>
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={line.name}
          accessibilityState={{ checked: draft.selected, disabled: line.scheduled }}
          disabled={line.scheduled}
          onPress={() => onChange((current) => ({ ...current, selected: !current.selected }))}
          style={[styles.checkBox, draft.selected ? null : styles.checkOff]}
        >
          {draft.selected ? <Icon name="check" size={14} color={semantic.textOnBrand} /> : null}
        </Pressable>
      </View>
      <View style={styles.divider} />
      <View style={styles.pair}>
        <View style={styles.pairField}>
          <Text variant="resultSub" color={semantic.textMuted}>
            {doseLabel}
          </Text>
          <Text variant="body">{line.doseLabel}</Text>
        </View>
        <View style={styles.pairField}>
          <TextField
            label={daysField}
            value={draft.days}
            onChangeText={(days) => onChange((current) => ({ ...current, days }))}
          />
        </View>
      </View>
      <Text variant="button" color={semantic.textSecondary}>
        {timesEachDay}
      </Text>
      <View style={styles.chips}>
        {timePresets.map((preset) => (
          <ChoiceChip
            key={preset.value}
            label={preset.label}
            selected={draft.times.includes(preset.value)}
            onPress={() =>
              onChange((current) => ({
                ...current,
                times: toggleTime(current.times, preset.value),
              }))
            }
          />
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={addTime}
          onPress={() =>
            onChange((current) => ({ ...current, times: toggleTime(current.times, '13:00') }))
          }
          style={styles.addTime}
        >
          <Icon name="plus" size={14} color={semantic.textAccent} />
          <Text variant="button" color={semantic.textAccent}>
            {addTime}
          </Text>
        </Pressable>
      </View>
      <SegmentedControl
        options={foodOptions}
        value={foodChoiceLabel(draft.food)}
        onChange={(label) => onChange((current) => ({ ...current, food: foodChoice(label) }))}
      />
      <TextField
        label={courseStock}
        value={draft.stockUnits}
        onChangeText={(stockUnits) => onChange((current) => ({ ...current, stockUnits }))}
      />
    </View>
  );
}
