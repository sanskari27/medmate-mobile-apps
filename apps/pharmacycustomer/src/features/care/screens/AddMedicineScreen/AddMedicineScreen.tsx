import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, SegmentedControl, Switch, Text, TextField } from '@medmate/base-components';
import { brand, mint, semantic } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadFamily, loadMedicine, saveMedicine, searchMedicines } from '../../store/care.slice';
import type { CatalogHit } from '../../types/care';
import { dayLetters, dosePresets, durationChoices, supplyDays, supplySentence, summarySentence, timePresets, toggleTime, toggleWeekday } from '../../utils/care';
import { ChoiceChip } from '../../components/ChoiceChip';
import {
  addMedicine,
  addToSchedule,
  careFailed,
  careLoading,
  daysLabel,
  doseLabel,
  durationTitle,
  endsLabel,
  everyDayHint,
  foundInCatalogue,
  forWhom,
  howMuch,
  lookUp,
  medicineNameLabel,
  missedDose,
  noteCount,
  noteLabel,
  remindersHint,
  remindersLabel,
  saveMedicine as saveMedicineLabel,
  setTheTimes,
  startsLabel,
  timesCount,
  unitsHint,
  unitsInStock,
  unitsPerDose,
  unitsPerDoseHint,
  whatAccent,
  whatLead,
  withFood,
} from '../../utils/copy';
import {
  applyDuration,
  doseFromLabel,
  emptyMedicineDraft,
  foodChoice,
  foodChoiceLabel,
  foodOptions,
  medicineDraftFrom,
  medicineInput,
  selectedDuration,
  todayIso,
  type MedicineDraft,
} from '../../utils/forms';
import { CareHeader } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { styles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function AddMedicineScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'AddMedicine'>>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const scheduleId = route.params?.scheduleId ?? null;
  const family = useAppSelector((state) => state.care.family);
  const familyStatus = useAppSelector((state) => state.care.familyStatus);
  const medicine = useAppSelector((state) => state.care.medicine);
  const medicineStatus = useAppSelector((state) => state.care.medicineStatus);
  const [draft, setDraft] = useState<MedicineDraft | null>(null);
  const [hits, setHits] = useState<CatalogHit[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(loadFamily());
    if (scheduleId) void dispatch(loadMedicine(scheduleId));
  }, [dispatch, scheduleId]);

  useEffect(() => {
    if (draft !== null) return;
    if (scheduleId && medicine && medicine.id === scheduleId) {
      setDraft(medicineDraftFrom(medicine));
      return;
    }
    if (!scheduleId) setDraft(emptyMedicineDraft(route.params?.memberId ?? '', todayIso()));
  }, [draft, medicine, route.params?.memberId, scheduleId]);

  const failed = scheduleId !== null && medicineStatus === 'failed';

  async function lookup(name: string) {
    if (name.trim().length < 2) {
      setHits([]);
      return;
    }
    const result = await dispatch(searchMedicines(name.trim()));
    if (searchMedicines.fulfilled.match(result)) setHits(result.payload);
    else setHits([]);
  }

  async function save(current: MedicineDraft) {
    const input = medicineInput(current);
    if (!input) {
      setError(careFailed);
      return;
    }
    const result = await dispatch(saveMedicine({ id: scheduleId, input }));
    if (saveMedicine.fulfilled.match(result)) {
      leaveCare(navigation);
      return;
    }
    setError(careFailed);
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top }]}>
        <CareHeader
          title={scheduleId ? saveMedicineLabel : addMedicine}
          headline={whatLead}
          accent={whatAccent}
          subtitle={setTheTimes}
          onBack={() => leaveCare(navigation)}
        />
        {familyStatus === 'failed' ? (
          <Text variant="body" style={styles.status}>
            {careFailed}
          </Text>
        ) : null}
        {failed ? (
          <View style={styles.statusBlock}>
            <Text variant="body">{careFailed}</Text>
            <Button label={careLoading} tone="outline" onPress={() => dispatch(loadMedicine(scheduleId))} />
          </View>
        ) : null}
        {!draft && !failed ? (
          <Text variant="body" style={styles.status}>
            {careLoading}
          </Text>
        ) : null}
        {draft ? (
          <View>
            <View style={styles.overlap}>
              <View style={styles.raised}>
                <Text variant="button" color={semantic.textSecondary}>
                  {forWhom}
                </Text>
                <View style={styles.chips}>
                  {family.map((person) => (
                    <ChoiceChip
                      key={person.id}
                      label={person.displayName}
                      selected={draft.memberId === person.id}
                      onPress={() => setDraft({ ...draft, memberId: person.id })}
                    />
                  ))}
                </View>
                <TextField
                  label={medicineNameLabel}
                  value={draft.name}
                  onChangeText={(name) => setDraft({ ...draft, name, productId: null })}
                />
                <Button label={lookUp} tone="outline" onPress={() => void lookup(draft.name)} />
                <View style={styles.chips}>
                  {hits.map((hit) => (
                    <ChoiceChip
                      key={hit.productId}
                      label={hit.name}
                      selected={draft.productId === hit.productId}
                      onPress={() => setDraft({ ...draft, name: hit.name, productId: hit.productId })}
                    />
                  ))}
                </View>
                {draft.productId ? (
                  <View style={styles.found}>
                    <Icon name="check" size={14} color={brand.green700} />
                    <Text variant="resultSub" color={brand.green700} style={styles.noteCopy}>
                      {foundInCatalogue}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
            <View style={styles.sheet}>
              <View style={styles.card}>
                <Text variant="resultName">{howMuch}</Text>
                <Text variant="button" color={semantic.textSecondary}>
                  {doseLabel}
                </Text>
                <View style={styles.chips}>
                  {dosePresets.map((preset) => (
                    <ChoiceChip
                      key={preset.label}
                      label={preset.label}
                      selected={draft.doseAmount === preset.amount && draft.doseUnit === preset.unit}
                      onPress={() => {
                        const dose = doseFromLabel(preset.label);
                        setDraft({ ...draft, doseAmount: dose.amount, doseUnit: dose.unit });
                      }}
                    />
                  ))}
                </View>
                <Text variant="button" color={semantic.textSecondary}>
                  {timesCount(draft.times.length)}
                </Text>
                <View style={styles.chips}>
                  {timePresets.map((preset) => (
                    <ChoiceChip
                      key={preset.value}
                      label={preset.label}
                      selected={draft.times.includes(preset.value)}
                      onPress={() => setDraft({ ...draft, times: toggleTime(draft.times, preset.value) })}
                    />
                  ))}
                </View>
                <Text variant="button" color={semantic.textSecondary}>
                  {withFood}
                </Text>
                <SegmentedControl
                  options={foodOptions}
                  value={foodChoiceLabel(draft.food)}
                  onChange={(label) => setDraft({ ...draft, food: foodChoice(label) })}
                />
                <Text variant="button" color={semantic.textSecondary}>
                  {daysLabel}
                </Text>
                <View style={styles.dayDots}>
                  {dayLetters.map((letter, index) => {
                    const selected = draft.weekdays.charAt(index) === '1';
                    return (
                      <Pressable
                        key={letter + String(index)}
                        accessibilityRole="button"
                        accessibilityLabel={letter}
                        accessibilityState={{ selected }}
                        onPress={() => setDraft({ ...draft, weekdays: toggleWeekday(draft.weekdays, index) })}
                        style={[styles.dayDot, { backgroundColor: selected ? brand.forest : semantic.surfaceSunken }]}
                      >
                        <Text variant="button" color={selected ? semantic.textOnBrand : semantic.textSecondary}>
                          {letter}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text variant="resultSub" color={semantic.textMuted}>
                  {everyDayHint}
                </Text>
              </View>
              <View style={styles.card}>
                <Text variant="resultName">{durationTitle}</Text>
                <View style={styles.chips}>
                  {durationChoices.map((choice) => (
                    <ChoiceChip
                      key={choice.id}
                      label={choice.label}
                      selected={selectedDuration(draft.startsOn, draft.endsOn) === choice.id}
                      onPress={() => setDraft(applyDuration(draft, choice.days))}
                    />
                  ))}
                </View>
                <TextField
                  label={startsLabel}
                  value={draft.startsOn}
                  onChangeText={(startsOn) => setDraft({ ...draft, startsOn })}
                />
                <TextField
                  label={endsLabel}
                  value={draft.endsOn ?? ''}
                  onChangeText={(endsOn) => setDraft({ ...draft, endsOn: endsOn.length === 0 ? null : endsOn })}
                />
                <TextField
                  label={unitsInStock}
                  value={draft.stockUnits}
                  onChangeText={(stockUnits) => setDraft({ ...draft, stockUnits })}
                />
                <Text variant="resultSub" color={semantic.textMuted}>
                  {unitsHint}
                </Text>
                <Text variant="resultSub" color={semantic.textMuted}>
                  {`${unitsPerDose}: ${draft.doseAmount}`}
                </Text>
                <Text variant="resultSub" color={semantic.textMuted}>
                  {unitsPerDoseHint}
                </Text>
                <Text variant="resultSub" color={brand.green700}>
                  {supplySentence(
                    supplyDays(Number(draft.stockUnits), draft.doseAmount, draft.weekdays, draft.times.length),
                  )}
                </Text>
              </View>
              <View style={styles.card}>
                <Switch
                  label={remindersLabel}
                  value={draft.reminders}
                  onValueChange={(reminders) => setDraft({ ...draft, reminders })}
                />
                <Text variant="resultSub" color={semantic.textMuted}>
                  {remindersHint}
                </Text>
                <TextField
                  label={noteLabel}
                  value={draft.note}
                  onChangeText={(note) => setDraft({ ...draft, note })}
                />
                <Text variant="resultSub" color={semantic.textMuted}>
                  {noteCount(draft.note)}
                </Text>
              </View>
              {draft.name.trim().length > 0 ? (
                <View style={styles.summary}>
                  <View style={styles.summaryRow}>
                    <Icon name="bell" size={16} color={brand.gold} />
                    <Text variant="resultSub" color={semantic.textOnBrand} style={styles.noteCopy}>
                      {summarySentence(draft.name, draft.doseAmount, draft.doseUnit, draft.times, draft.food)}
                    </Text>
                  </View>
                  <Text variant="caption" color={mint[200]}>
                    {remindersHint}
                  </Text>
                </View>
              ) : null}
              {error ? <Text variant="body">{error}</Text> : null}
              <Button
                label={scheduleId ? saveMedicineLabel : addToSchedule}
                tone="filled"
                size="large"
                onPress={() => void save(draft)}
                style={{ height: 48 }}
              />
              <View style={styles.note}>
                <Icon name="info" size={16} color={brand.green700} />
                <Text variant="caption" color={brand.green700} style={styles.noteCopy}>
                  {missedDose}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
