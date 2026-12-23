import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Icon,
  SegmentedControl,
  Switch,
  Text,
  TextField,
  useTheme,
  Pressable,
} from '@medmate/base-components';
import { brand, mint, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadFamily, loadMedicine, saveMedicine, searchMedicines } from '../../store/care.slice';
import type { CatalogHit } from '../../types/care';
import {
  dayLetters,
  dosePresets,
  durationChoices,
  supplyDays,
  supplySentence,
  summarySentence,
  timePresets,
  toggleTime,
  toggleWeekday,
} from '../../utils/care';
import { ChoiceChip } from '../../components/ChoiceChip';
import { BirthdayField } from '../../components/BirthdayField';
import {
  addMedicine,
  addToSchedule,
  careFailed,
  careLoading,
  daysLabel,
  doseLabel,
  durationTitle,
  endsBeforeStarts,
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
import { endsBeforeStart, formatCourseDate, parseIso } from '../../utils/birthday';
import {
  applyDuration,
  changeStartsOn,
  doseFromLabel,
  emptyMedicineDraft,
  foodChoice,
  foodChoiceLabel,
  foodOptions,
  medicineDraftFrom,
  medicineFieldErrors,
  medicineInput,
  selectedDuration,
  todayIso,
  type MedicineDraft,
} from '../../utils/forms';
import { CareHeader, CareScreen } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { useDosageStyles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function AddMedicineScreen() {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<DashboardStackParamList, 'AddMedicine'>>();
  const dispatch = useAppDispatch();
  const scheduleId = route.params?.scheduleId ?? null;
  const family = useAppSelector((state) => state.care.family);
  const familyStatus = useAppSelector((state) => state.care.familyStatus);
  const medicine = useAppSelector((state) => state.care.medicine);
  const medicineStatus = useAppSelector((state) => state.care.medicineStatus);
  const [draft, setDraft] = useState<MedicineDraft | null>(null);
  const [hits, setHits] = useState<CatalogHit[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
    setShowErrors(true);
    setSaveError(null);
    const input = medicineInput(current);
    if (!input) return;
    const result = await dispatch(saveMedicine({ id: scheduleId, input }));
    if (saveMedicine.fulfilled.match(result)) {
      leaveCare(navigation);
      return;
    }
    setSaveError(careFailed);
  }

  const errors = showErrors && draft ? medicineFieldErrors(draft) : {};

  return (
    <CareScreen>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + spacing.giant }]}
      >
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
            <Button
              label={careLoading}
              tone="outline"
              onPress={() => dispatch(loadMedicine(scheduleId))}
            />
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
                <View style={styles.field}>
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
                  {errors.memberId ? (
                    <Text variant="caption" color={semantic.danger}>
                      {errors.memberId}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.field}>
                  <Text variant="button" color={semantic.textSecondary}>
                    {medicineNameLabel}
                  </Text>
                  <View style={styles.searchShell}>
                    <Icon name="search" size={18} color={semantic.textMuted} />
                    <TextInput
                      accessibilityLabel={medicineNameLabel}
                      value={draft.name}
                      placeholder={lookUp}
                      placeholderTextColor={semantic.textFaint}
                      autoCorrect={false}
                      onChangeText={(name) => {
                        setDraft({ ...draft, name, productId: null });
                        void lookup(name);
                      }}
                      style={styles.searchInput}
                    />
                  </View>
                  {errors.name ? (
                    <Text variant="caption" color={semantic.danger}>
                      {errors.name}
                    </Text>
                  ) : null}
                  {hits.length > 0 ? (
                    <View style={styles.resultList}>
                      {hits.map((hit, index) => {
                        const selected = draft.productId === hit.productId;
                        return (
                          <View key={hit.productId}>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={hit.name}
                              accessibilityState={{ selected }}
                              onPress={() =>
                                setDraft({ ...draft, name: hit.name, productId: hit.productId })
                              }
                              style={[styles.resultRow, selected ? styles.resultOn : null]}
                            >
                              <View style={[styles.iconTile, styles.tileOff]}>
                                <Icon name="pill" size={18} color={semantic.textAccent} />
                              </View>
                              <Text variant="filterLabel" numberOfLines={2} style={styles.noteCopy}>
                                {hit.name}
                              </Text>
                              <Icon
                                name={selected ? 'check' : 'chev-r'}
                                size={16}
                                color={selected ? semantic.textAccentStrong : semantic.textMuted}
                              />
                            </Pressable>
                            {index < hits.length - 1 ? <View style={styles.divider} /> : null}
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                  {draft.productId ? (
                    <View style={styles.found}>
                      <Icon name="check" size={14} color={semantic.textAccentStrong} />
                      <Text
                        variant="resultSub"
                        color={semantic.textAccentStrong}
                        style={styles.noteCopy}
                      >
                        {foundInCatalogue}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
            <View style={styles.sheet}>
              <View style={styles.formCard}>
                <View style={styles.lineHead}>
                  <View style={[styles.iconTile, styles.tileOff]}>
                    <Icon name="pill" size={18} color={semantic.textAccent} />
                  </View>
                  <Text variant="resultName" style={styles.noteCopy}>
                    {howMuch}
                  </Text>
                </View>
                <View style={styles.field}>
                  <Text variant="button" color={semantic.textSecondary}>
                    {doseLabel}
                  </Text>
                  <View style={styles.chips}>
                    {dosePresets.map((preset) => (
                      <ChoiceChip
                        key={preset.label}
                        label={preset.label}
                        selected={
                          draft.doseAmount === preset.amount && draft.doseUnit === preset.unit
                        }
                        onPress={() => {
                          const dose = doseFromLabel(preset.label);
                          setDraft({ ...draft, doseAmount: dose.amount, doseUnit: dose.unit });
                        }}
                      />
                    ))}
                  </View>
                </View>
                <View style={styles.field}>
                  <Text variant="button" color={semantic.textSecondary}>
                    {timesCount(draft.times.length)}
                  </Text>
                  <View style={styles.optionList}>
                    {timePresets.map((preset, index) => {
                      const selected = draft.times.includes(preset.value);
                      return (
                        <View key={preset.value}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={preset.label}
                            accessibilityState={{ selected }}
                            onPress={() =>
                              setDraft({ ...draft, times: toggleTime(draft.times, preset.value) })
                            }
                            style={[styles.optionRow, selected ? styles.optionOn : null]}
                          >
                            <Text
                              variant="filterLabel"
                              color={selected ? semantic.textAccentStrong : semantic.text}
                            >
                              {preset.label}
                            </Text>
                            {selected ? (
                              <Icon name="check" size={16} color={semantic.textAccentStrong} />
                            ) : null}
                          </Pressable>
                          {index < timePresets.length - 1 ? <View style={styles.divider} /> : null}
                        </View>
                      );
                    })}
                  </View>
                  {errors.times ? (
                    <Text variant="caption" color={semantic.danger}>
                      {errors.times}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.field}>
                  <Text variant="button" color={semantic.textSecondary}>
                    {withFood}
                  </Text>
                  <SegmentedControl
                    options={foodOptions}
                    value={foodChoiceLabel(draft.food)}
                    onChange={(label) => setDraft({ ...draft, food: foodChoice(label) })}
                  />
                </View>
                <View style={styles.field}>
                  <Text variant="button" color={semantic.textSecondary}>
                    {daysLabel}
                  </Text>
                  <View style={styles.dayTray}>
                    {dayLetters.map((letter, index) => {
                      const selected = draft.weekdays.charAt(index) === '1';
                      return (
                        <Pressable
                          key={letter + String(index)}
                          accessibilityRole="button"
                          accessibilityLabel={letter}
                          accessibilityState={{ selected }}
                          onPress={() =>
                            setDraft({ ...draft, weekdays: toggleWeekday(draft.weekdays, index) })
                          }
                          style={[
                            styles.dayDot,
                            { backgroundColor: selected ? semantic.anchor : semantic.surface },
                          ]}
                        >
                          <Text
                            variant="button"
                            color={selected ? semantic.textOnBrand : semantic.textSecondary}
                          >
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
              </View>
              <View style={styles.formCard}>
                <View style={styles.lineHead}>
                  <View style={[styles.iconTile, styles.tileOff]}>
                    <Icon name="clock" size={18} color={semantic.textAccent} />
                  </View>
                  <Text variant="resultName" style={styles.noteCopy}>
                    {durationTitle}
                  </Text>
                </View>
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
                <BirthdayField
                  label={startsLabel}
                  value={draft.startsOn}
                  shown={formatCourseDate(draft.startsOn)}
                  error={errors.startsOn}
                  minimum={null}
                  maximum={null}
                  onChange={(startsOn) => setDraft(changeStartsOn(draft, startsOn))}
                />
                <BirthdayField
                  label={endsLabel}
                  value={draft.endsOn ?? ''}
                  shown={draft.endsOn ? formatCourseDate(draft.endsOn) : null}
                  today={parseIso(draft.startsOn) ? draft.startsOn : undefined}
                  minimum={parseIso(draft.startsOn) ? draft.startsOn : null}
                  maximum={null}
                  error={
                    errors.endsOn ??
                    (endsBeforeStart(draft.startsOn, draft.endsOn) ? endsBeforeStarts : undefined)
                  }
                  onChange={(endsOn) => setDraft({ ...draft, endsOn })}
                />
                <TextField
                  label={unitsInStock}
                  value={draft.stockUnits}
                  error={errors.stockUnits}
                  onChangeText={(stockUnits) => setDraft({ ...draft, stockUnits })}
                />
                <View style={styles.stockBox}>
                  <Text variant="filterLabel" color={semantic.textAccentStrong}>
                    {supplySentence(
                      supplyDays(
                        Number(draft.stockUnits),
                        draft.doseAmount,
                        draft.weekdays,
                        draft.times.length,
                      ),
                    )}
                  </Text>
                  <Text variant="resultSub" color={semantic.textMuted}>
                    {`${unitsPerDose}: ${draft.doseAmount}. ${unitsPerDoseHint}`}
                  </Text>
                  <Text variant="resultSub" color={semantic.textMuted}>
                    {unitsHint}
                  </Text>
                </View>
              </View>
              <View style={styles.formCard}>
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
                      {summarySentence(
                        draft.name,
                        draft.doseAmount,
                        draft.doseUnit,
                        draft.times,
                        draft.food,
                      )}
                    </Text>
                  </View>
                  <Text variant="caption" color={mint[200]}>
                    {remindersHint}
                  </Text>
                </View>
              ) : null}
              {saveError ? (
                <Text variant="caption" color={semantic.danger}>
                  {saveError}
                </Text>
              ) : null}
              <Button
                label={scheduleId ? saveMedicineLabel : addToSchedule}
                tone="filled"
                size="large"
                onPress={() => void save(draft)}
                style={{ height: 48 }}
              />
              <View style={styles.note}>
                <Icon name="info" size={16} color={semantic.textAccentStrong} />
                <Text variant="caption" color={semantic.textAccentStrong} style={styles.noteCopy}>
                  {missedDose}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </CareScreen>
  );
}
