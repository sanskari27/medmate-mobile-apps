import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Checkbox, FilterChip, InfoNote, SegmentedControl, TextField } from '@medmate/base-components';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadFamily, saveMember } from '../../store/care.slice';
import { allergyChoices, conditionChoices, consentCopy, relationLabel, relations } from '../../utils/care';
import {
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
  memberInput,
  toggleId,
  type MemberDraft,
} from '../../utils/forms';
import { CareHeader } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { styles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function FamilyMemberScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'FamilyMember'>>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const memberId = route.params?.memberId ?? null;
  const family = useAppSelector((state) => state.care.family);
  const status = useAppSelector((state) => state.care.familyStatus);
  const [draft, setDraft] = useState<MemberDraft | null>(memberId ? null : emptyMemberDraft());
  const [error, setError] = useState<string | null>(null);
  const current = memberId ? family.find((member) => member.id === memberId) ?? null : null;
  const missing = memberId !== null && status === 'ready' && current === null;

  useEffect(() => {
    if (memberId) void dispatch(loadFamily());
  }, [dispatch, memberId]);

  useEffect(() => {
    if (!memberId || draft !== null || !current) return;
    setDraft(memberDraftFrom(current));
  }, [current, draft, memberId]);

  async function save(value: MemberDraft) {
    const input = memberInput(value);
    if (!input) {
      setError(careFailed);
      return;
    }
    const result = await dispatch(saveMember({ id: memberId, input }));
    if (saveMember.fulfilled.match(result)) {
      leaveCare(navigation);
      return;
    }
    setError(careFailed);
  }

  const failed = status === 'failed' || missing;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top }]}>
        <CareHeader
          title={memberId ? editMemberTitle : newMemberTitle}
          subtitle={whoAreYouAdding}
          icon="user"
          onBack={() => leaveCare(navigation)}
        />
        {failed ? (
          <View style={styles.statusBlock}>
            <Text style={styles.status}>{careFailed}</Text>
            <Button label={tryAgain} tone="outline" onPress={() => dispatch(loadFamily())} />
          </View>
        ) : null}
        {!draft && !failed ? <Text style={styles.status}>{careLoading}</Text> : null}
        {draft ? (
          <View style={styles.body}>
            <Text style={styles.meta}>{relationHint}</Text>
            {draft.relation === 'self' ? (
              <Text style={styles.section}>{youTag}</Text>
            ) : (
              <View style={styles.chips}>
                {relations.map((relation) => (
                  <FilterChip
                    key={relation}
                    label={relationLabel(relation)}
                    selected={draft.relation === relation}
                    onPress={() => setDraft({ ...draft, relation })}
                  />
                ))}
              </View>
            )}
            <TextField
              label={fullNameLabel}
              value={draft.displayName}
              onChangeText={(displayName) => setDraft({ ...draft, displayName })}
            />
            <Text style={styles.meta}>{fullNameHint}</Text>
            {draft.relation === 'self' ? null : (
              <View style={styles.field}>
                <Text style={styles.section}>{howOld}</Text>
                <SegmentedControl
                  options={ageOptions}
                  value={draft.ageMode === 'age' ? ageMode : birthdayMode}
                  onChange={(value) => setDraft({ ...draft, ageMode: value === ageMode ? 'age' : 'birthday' })}
                />
                {draft.ageMode === 'birthday' ? (
                  <TextField
                    label={birthdayLabel}
                    value={draft.birthday}
                    onChangeText={(birthday) => setDraft({ ...draft, birthday })}
                  />
                ) : (
                  <TextField
                    label={ageInYears}
                    value={draft.ageYears}
                    onChangeText={(ageYears) => setDraft({ ...draft, ageYears })}
                  />
                )}
                <Text style={styles.meta}>{ageHint}</Text>
                <Checkbox
                  label={consentCopy(draft.relation)}
                  checked={draft.consent}
                  onChange={(consent) => setDraft({ ...draft, consent })}
                />
              </View>
            )}
            <Text style={styles.section}>{healthDetails}</Text>
            <Text style={styles.meta}>{optionalTag}</Text>
            <Text style={styles.meta}>{healthHint}</Text>
            <Text style={styles.meta}>{conditionsLabel}</Text>
            <View style={styles.chips}>
              {conditionChoices.map((choice) => (
                <FilterChip
                  key={choice.id}
                  label={choice.label}
                  selected={draft.conditions.includes(choice.id)}
                  onPress={() => setDraft({ ...draft, conditions: toggleId(draft.conditions, choice.id) })}
                />
              ))}
            </View>
            <Text style={styles.meta}>{allergiesLabel}</Text>
            <View style={styles.chips}>
              {allergyChoices.map((choice) => (
                <FilterChip
                  key={choice.id}
                  label={choice.label}
                  selected={draft.allergies.includes(choice.id)}
                  onPress={() => setDraft({ ...draft, allergies: toggleId(draft.allergies, choice.id) })}
                />
              ))}
            </View>
            <TextField
              label={mobileLabel}
              value={draft.mobile}
              onChangeText={(mobile) => setDraft({ ...draft, mobile })}
            />
            <Text style={styles.meta}>{mobileHint}</Text>
            {error ? <Text style={styles.status}>{error}</Text> : null}
            <Button label={memberId ? saveMemberLabel : addToFamily} onPress={() => void save(draft)} />
            <InfoNote message={savedNote} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
