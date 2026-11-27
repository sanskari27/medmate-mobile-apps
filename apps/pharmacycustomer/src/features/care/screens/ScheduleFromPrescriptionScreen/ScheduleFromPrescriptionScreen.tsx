import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, Checkbox, FilterChip, SegmentedControl, TextField } from '@medmate/base-components';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { confirmSchedule, loadFamily, loadPrescription } from '../../store/care.slice';
import type { PrescriptionLine } from '../../types/care';
import { confirmLabel, issuedLabel, timePresets, toggleTime } from '../../utils/care';
import {
  addTime,
  alreadyScheduled,
  asWritten,
  careFailed,
  careLoading,
  courseStock,
  daysField,
  nothingStarts,
  prescriptionEmpty,
  prescriptionTitle,
  rxTag,
  tryAgain,
  whoseMedicines,
  withFood,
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
import { CareHeader } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { styles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function ScheduleFromPrescriptionScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'ScheduleFromPrescription'>>();
  const insets = useSafeAreaInsets();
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
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top }]}>
        <CareHeader title={prescriptionTitle} subtitle={asWritten} icon="pill" onBack={() => leaveCare(navigation)} />
        {status === 'failed' ? (
          <View style={styles.statusBlock}>
            <Text style={styles.status}>{careFailed}</Text>
            <Button label={tryAgain} tone="outline" onPress={() => dispatch(loadPrescription(prescriptionId))} />
          </View>
        ) : null}
        {status === 'loading' || status === 'idle' ? <Text style={styles.status}>{careLoading}</Text> : null}
        {ready && prescription === null ? <Text style={styles.status}>{prescriptionEmpty}</Text> : null}
        {ready && prescription && drafts ? (
          <View style={styles.body}>
            <Text style={styles.meta}>{issuedLabel(prescription.source, prescription.issuedOn)}</Text>
            <Text style={styles.section}>{whoseMedicines}</Text>
            <View style={styles.chips}>
              {family.map((person) => (
                <FilterChip
                  key={person.id}
                  label={person.displayName}
                  selected={memberId === person.id}
                  onPress={() => setMemberId(person.id)}
                />
              ))}
            </View>
            {pairs.map(({ line, draft }) => (
              <LineCard key={line.id} line={line} draft={draft} onChange={(change) => update(line.id, change)} />
            ))}
            <Text style={styles.meta}>{nothingStarts}</Text>
            {error ? <Text style={styles.status}>{error}</Text> : null}
            {memberId === null ? null : (
              <Button
                label={confirmLabel(selected)}
                onPress={() => void confirm(drafts, memberId, prescription.id)}
              />
            )}
          </View>
        ) : null}
      </ScrollView>
    </View>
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
  return (
    <Card>
      <Text style={styles.section}>{line.name}</Text>
      <Text style={styles.meta}>{line.doseLabel}</Text>
      {line.rx ? <Badge label={rxTag} tone="warning" /> : null}
      {line.scheduled ? <Badge label={alreadyScheduled} tone="neutral" /> : null}
      <Checkbox
        label={line.name}
        checked={draft.selected}
        disabled={line.scheduled}
        onChange={(selected) => onChange((current) => ({ ...current, selected }))}
      />
      <TextField
        label={daysField}
        value={draft.days}
        onChangeText={(days) => onChange((current) => ({ ...current, days }))}
      />
      <TextField
        label={courseStock}
        value={draft.stockUnits}
        onChangeText={(stockUnits) => onChange((current) => ({ ...current, stockUnits }))}
      />
      <View style={styles.chips}>
        {timePresets.map((preset) => (
          <FilterChip
            key={preset.value}
            label={preset.label}
            selected={draft.times.includes(preset.value)}
            onPress={() => onChange((current) => ({ ...current, times: toggleTime(current.times, preset.value) }))}
          />
        ))}
      </View>
      <Button
        label={addTime}
        tone="outline"
        onPress={() => onChange((current) => ({ ...current, times: toggleTime(current.times, '13:00') }))}
      />
      <Text style={styles.meta}>{withFood}</Text>
      <SegmentedControl
        options={foodOptions}
        value={foodChoiceLabel(draft.food)}
        onChange={(label) => onChange((current) => ({ ...current, food: foodChoice(label) }))}
      />
    </Card>
  );
}
