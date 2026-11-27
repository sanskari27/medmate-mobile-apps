import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  FilterChip,
  InfoNote,
  SegmentedControl,
  Switch,
  TextField,
} from '@medmate/base-components';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadFamily, loadMedicine, saveMedicine, searchMedicines } from '../../store/care.slice';
import type { CatalogHit } from '../../types/care';
import { dayLetters, dosePresets, durationChoices, supplyDays, supplySentence, summarySentence, timePresets, toggleTime, toggleWeekday } from '../../utils/care';
import {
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
  whatDoYouTake,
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
          title={scheduleId ? saveMedicineLabel : addToSchedule}
          subtitle={whatDoYouTake}
          onBack={() => leaveCare(navigation)}
        />
        {familyStatus === 'failed' ? <Text style={styles.status}>{careFailed}</Text> : null}
        {failed ? (
          <View style={styles.statusBlock}>
            <Text style={styles.status}>{careFailed}</Text>
            <Button label={careLoading} tone="outline" onPress={() => dispatch(loadMedicine(scheduleId))} />
          </View>
        ) : null}
        {!draft && !failed ? <Text style={styles.status}>{careLoading}</Text> : null}
        {draft ? (
          <View style={styles.body}>
            <Text style={styles.section}>{forWhom}</Text>
            <View style={styles.chips}>
              {family.map((person) => (
                <FilterChip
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
            {hits.map((hit) => (
              <FilterChip
                key={hit.productId}
                label={hit.name}
                selected={draft.productId === hit.productId}
                onPress={() => setDraft({ ...draft, name: hit.name, productId: hit.productId })}
              />
            ))}
            {draft.productId ? <Text style={styles.meta}>{foundInCatalogue}</Text> : null}
            <Text style={styles.section}>{howMuch}</Text>
            <Text style={styles.meta}>{doseLabel}</Text>
            <View style={styles.chips}>
              {dosePresets.map((preset) => (
                <FilterChip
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
            <Text style={styles.meta}>{timesCount(draft.times.length)}</Text>
            <View style={styles.chips}>
              {timePresets.map((preset) => (
                <FilterChip
                  key={preset.value}
                  label={preset.label}
                  selected={draft.times.includes(preset.value)}
                  onPress={() => setDraft({ ...draft, times: toggleTime(draft.times, preset.value) })}
                />
              ))}
            </View>
            <Text style={styles.meta}>{withFood}</Text>
            <SegmentedControl
              options={foodOptions}
              value={foodChoiceLabel(draft.food)}
              onChange={(label) => setDraft({ ...draft, food: foodChoice(label) })}
            />
            <Text style={styles.meta}>{daysLabel}</Text>
            <Text style={styles.meta}>{everyDayHint}</Text>
            <View style={styles.chips}>
              {dayLetters.map((letter, index) => (
                <FilterChip
                  key={letter + String(index)}
                  label={letter}
                  selected={draft.weekdays.charAt(index) === '1'}
                  onPress={() => setDraft({ ...draft, weekdays: toggleWeekday(draft.weekdays, index) })}
                />
              ))}
            </View>
            <Text style={styles.section}>{durationTitle}</Text>
            <View style={styles.chips}>
              {durationChoices.map((choice) => (
                <FilterChip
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
            <Text style={styles.meta}>{unitsHint}</Text>
            <Text style={styles.meta}>{`${unitsPerDose}: ${draft.doseAmount}`}</Text>
            <Text style={styles.meta}>{unitsPerDoseHint}</Text>
            <Text style={styles.meta}>
              {supplySentence(supplyDays(Number(draft.stockUnits), draft.doseAmount, draft.weekdays, draft.times.length))}
            </Text>
            <Switch
              label={remindersLabel}
              value={draft.reminders}
              onValueChange={(reminders) => setDraft({ ...draft, reminders })}
            />
            <Text style={styles.meta}>{remindersHint}</Text>
            <TextField
              label={noteLabel}
              value={draft.note}
              onChangeText={(note) => setDraft({ ...draft, note })}
            />
            <Text style={styles.meta}>{noteCount(draft.note)}</Text>
            <Text style={styles.meta}>{summarySentence(draft.name, draft.doseAmount, draft.doseUnit, draft.times, draft.food)}</Text>
            {error ? <Text style={styles.status}>{error}</Text> : null}
            <Button
              label={scheduleId ? saveMedicineLabel : addToSchedule}
              onPress={() => void save(draft)}
            />
            <InfoNote message={missedDose} />
            <Text style={styles.meta}>{setTheTimes}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
