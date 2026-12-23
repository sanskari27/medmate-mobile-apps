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
import { brand, mint, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadFamily, saveMember } from '../../store/care.slice';
import {
  allergyChoices,
  conditionChoices,
  consentCopy,
  relationLabel,
  relations,
} from '../../utils/care';
import type { Relation } from '../../types/care';
import { BirthdayField } from '../../components/BirthdayField';
import { ChoiceChip } from '../../components/ChoiceChip';
import {
  addFamilyMember,
  addToFamily,
  ageHint,
  ageInYears,
  ageMode,
  allergiesLabel,
  birthdayLabel,
  birthdayMode,
  careFailed,
  careLoading,
  conditionsLabel,
  editMemberTitle,
  fullNameHint,
  fullNameLabel,
  healthDetails,
  healthHint,
  howOld,
  mobileHint,
  mobileLabel,
  newMemberTitle,
  optionalTag,
  relationHint,
  saveMember as saveMemberLabel,
  savedNote,
  tryAgain,
  whoAreYouAdding,
  youTag,
} from '../../utils/copy';
import {
  ageOptions,
  emptyMemberDraft,
  memberDraftFrom,
  memberFieldErrors,
  memberInput,
  toggleId,
  type MemberDraft,
} from '../../utils/forms';
import { CareHeader, CareScreen } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { useDosageStyles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function FamilyMemberScreen() {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'FamilyMember'>>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const memberId = route.params?.memberId ?? null;
  const family = useAppSelector((state) => state.care.family);
  const status = useAppSelector((state) => state.care.familyStatus);
  const [draft, setDraft] = useState<MemberDraft | null>(memberId ? null : emptyMemberDraft());
  const [showErrors, setShowErrors] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const current = memberId ? (family.find((member) => member.id === memberId) ?? null) : null;
  const missing = memberId !== null && status === 'ready' && current === null;

  useEffect(() => {
    if (memberId) void dispatch(loadFamily());
  }, [dispatch, memberId]);

  useEffect(() => {
    if (!memberId || draft !== null || !current) return;
    setDraft(memberDraftFrom(current));
  }, [current, draft, memberId]);

  async function save(value: MemberDraft) {
    setShowErrors(true);
    setSaveError(null);
    const input = memberInput(value);
    if (!input) return;
    const result = await dispatch(saveMember({ id: memberId, input }));
    if (saveMember.fulfilled.match(result)) {
      leaveCare(navigation);
      return;
    }
    setSaveError(careFailed);
  }

  const failed = status === 'failed' || missing;
  const self = draft?.relation === 'self';
  const errors = showErrors && draft ? memberFieldErrors(draft) : {};

  return (
    <CareScreen
      footer={
        draft ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
            <Button
              label={memberId ? saveMemberLabel : addToFamily}
              tone="filled"
              size="large"
              onPress={() => void save(draft)}
              style={{ height: 48 }}
            />
          </View>
        ) : null
      }
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.page, { paddingBottom: spacing.lg }]}
      >
        <CareHeader
          title={memberId ? editMemberTitle : addFamilyMember}
          onBack={() => leaveCare(navigation)}
        >
          {draft ? (
            <View style={styles.heroPerson}>
              <View style={[styles.avatar, { backgroundColor: brand.gold }]}>
                <Icon name="user" size={28} color={brand.forest} />
              </View>
              <View style={styles.memberCopy}>
                <Text variant="sectionTitle" color={semantic.textOnBrand} numberOfLines={1}>
                  {draft.displayName.length > 0 ? draft.displayName : newMemberTitle}
                </Text>
                <Text variant="caption" color={mint[200]}>
                  {memberSubtitle(draft)}
                </Text>
              </View>
            </View>
          ) : null}
        </CareHeader>
        {failed ? (
          <View style={styles.statusBlock}>
            <Text variant="body">{careFailed}</Text>
            <Button label={tryAgain} tone="outline" onPress={() => dispatch(loadFamily())} />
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
                <Text variant="resultName">{self ? fullNameLabel : whoAreYouAdding}</Text>
                <Text variant="resultSub" color={semantic.textMuted}>
                  {self ? fullNameHint : relationHint}
                </Text>
                {self ? null : (
                  <RelationPicker
                    value={draft.relation}
                    onChange={(relation) => setDraft({ ...draft, relation })}
                  />
                )}
                <TextField
                  label={fullNameLabel}
                  value={draft.displayName}
                  error={errors.displayName}
                  onChangeText={(displayName) => setDraft({ ...draft, displayName })}
                />
              </View>
            </View>
            <View style={styles.sheet}>
              {self ? null : (
                <View style={styles.formCard}>
                  <Text variant="resultName">{howOld}</Text>
                  <SegmentedControl
                    options={ageOptions}
                    value={draft.ageMode === 'age' ? ageMode : birthdayMode}
                    onChange={(value) =>
                      setDraft({ ...draft, ageMode: value === ageMode ? 'age' : 'birthday' })
                    }
                  />
                  {draft.ageMode === 'birthday' ? (
                    <BirthdayField
                      label={birthdayLabel}
                      value={draft.birthday}
                      error={errors.birthday}
                      onChange={(birthday) => setDraft({ ...draft, birthday })}
                    />
                  ) : (
                    <TextField
                      label={ageInYears}
                      value={draft.ageYears}
                      error={errors.ageYears}
                      onChangeText={(ageYears) => setDraft({ ...draft, ageYears })}
                    />
                  )}
                  <Text variant="resultSub" color={semantic.textMuted}>
                    {ageHint}
                  </Text>
                </View>
              )}
              <View style={styles.formCard}>
                <View style={styles.nameRow}>
                  <View style={[styles.iconTile, styles.tileOff]}>
                    <Icon name="shield" size={18} color={semantic.textAccent} />
                  </View>
                  <Text variant="resultName" style={styles.noteCopy}>
                    {healthDetails}
                  </Text>
                  <View style={styles.weekTag}>
                    <Text variant="tag" color={semantic.textAccentStrong}>
                      {optionalTag}
                    </Text>
                  </View>
                </View>
                <Text variant="resultSub" color={semantic.textMuted}>
                  {healthHint}
                </Text>
                <View style={styles.field}>
                  <Text variant="button" color={semantic.textSecondary}>
                    {conditionsLabel}
                  </Text>
                  <View style={styles.chips}>
                    {conditionChoices.map((choice) => (
                      <ChoiceChip
                        key={choice.id}
                        label={choice.label}
                        selected={draft.conditions.includes(choice.id)}
                        onPress={() =>
                          setDraft({ ...draft, conditions: toggleId(draft.conditions, choice.id) })
                        }
                      />
                    ))}
                  </View>
                </View>
                <View style={styles.field}>
                  <Text variant="button" color={semantic.textSecondary}>
                    {allergiesLabel}
                  </Text>
                  <View style={styles.chips}>
                    {allergyChoices.map((choice) => (
                      <ChoiceChip
                        key={choice.id}
                        label={choice.label}
                        selected={draft.allergies.includes(choice.id)}
                        onPress={() =>
                          setDraft({ ...draft, allergies: toggleId(draft.allergies, choice.id) })
                        }
                      />
                    ))}
                  </View>
                </View>
                <TextField
                  label={mobileLabel}
                  value={draft.mobile}
                  onChangeText={(mobile) => setDraft({ ...draft, mobile })}
                />
                <Text variant="resultSub" color={semantic.textMuted}>
                  {mobileHint}
                </Text>
              </View>
              {self ? null : (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={consentCopy(draft.relation)}
                  accessibilityState={{ checked: draft.consent }}
                  onPress={() => setDraft({ ...draft, consent: !draft.consent })}
                  style={styles.consent}
                >
                  <View style={[styles.checkBox, draft.consent ? null : styles.checkOff]}>
                    {draft.consent ? (
                      <Icon name="check" size={14} color={semantic.textOnBrand} />
                    ) : null}
                  </View>
                  <Text variant="caption" style={styles.noteCopy}>
                    {consentCopy(draft.relation)}
                  </Text>
                </Pressable>
              )}
              {errors.consent ? (
                <Text variant="caption" color={semantic.danger}>
                  {errors.consent}
                </Text>
              ) : null}
              <View style={styles.note}>
                <Icon name="shield" size={16} color={semantic.textAccentStrong} />
                <Text variant="caption" color={semantic.textAccentStrong} style={styles.noteCopy}>
                  {savedNote}
                </Text>
              </View>
              {saveError ? (
                <Text variant="caption" color={semantic.danger}>
                  {saveError}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </CareScreen>
  );
}

function RelationPicker({
  value,
  onChange,
}: {
  value: Relation;
  onChange: (relation: Relation) => void;
}) {
  const styles = useDosageStyles();
  const cells = relations.slice(0, 9);
  const wide = relations[9];
  return (
    <View style={styles.field}>
      <View style={styles.relationGrid}>
        {cells.map((relation) => (
          <View key={relation} style={styles.relationCell}>
            <RelationChoice
              relation={relation}
              selected={value === relation}
              onPress={() => onChange(relation)}
            />
          </View>
        ))}
      </View>
      <RelationChoice
        relation={wide}
        selected={value === wide}
        wide
        onPress={() => onChange(wide)}
      />
    </View>
  );
}

function RelationChoice({
  relation,
  selected,
  wide = false,
  onPress,
}: {
  relation: Relation;
  selected: boolean;
  wide?: boolean;
  onPress: () => void;
}) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={relationLabel(relation)}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.relationButton,
        wide ? styles.relationWide : null,
        selected ? styles.choiceOn : styles.choiceOff,
      ]}
    >
      <Text
        variant="button"
        color={selected ? semantic.textOnBrand : semantic.textSecondary}
        numberOfLines={2}
        style={styles.relationCopy}
      >
        {relationLabel(relation)}
      </Text>
    </Pressable>
  );
}

function memberSubtitle(draft: MemberDraft): string {
  if (draft.relation === 'self') return youTag;
  const relation = relationLabel(draft.relation);
  if (draft.ageMode === 'age' && draft.ageYears.length > 0)
    return `${relation} · ${draft.ageYears} yrs`;
  return relation;
}
