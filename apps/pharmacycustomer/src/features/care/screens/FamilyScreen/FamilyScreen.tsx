import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text, useTheme, Pressable } from '@medmate/base-components';
import { brand, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadFamily } from '../../store/care.slice';
import type { FamilyMember } from '../../types/care';
import {
  allergyChoices,
  avatarInitials,
  choiceLabel,
  conditionChoices,
  medicineCountLine,
  memberLine,
  relationLabel,
} from '../../utils/care';
import {
  addFamilyMember,
  careFailed,
  careLoading,
  editName,
  familyAccent,
  familyLead,
  familyLeadWords,
  familyPermission,
  familyPrivacy,
  familyScreenTitle,
  scheduleLabel,
  scheduleName,
  tryAgain,
  youTag,
} from '../../utils/copy';
import { CareHeader, CareScreen } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { useDosageStyles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function FamilyScreen() {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const members = useAppSelector((state) => state.care.family);
  const status = useAppSelector((state) => state.care.familyStatus);

  useEffect(() => {
    void dispatch(loadFamily());
  }, [dispatch]);

  const [first, ...rest] = members;

  return (
    <CareScreen
      footer={
        status === 'ready' ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
            <Button
              label={addFamilyMember}
              icon="plus"
              tone="filled"
              size="large"
              onPress={() => navigation.navigate('FamilyMember')}
              style={{ height: 48 }}
            />
          </View>
        ) : null
      }
    >
      <ScrollView contentContainerStyle={[styles.page, { paddingBottom: spacing.lg }]}>
        <CareHeader
          title={familyScreenTitle}
          headline={familyLeadWords}
          accent={familyAccent}
          subtitle={familyLead}
          onBack={() => leaveCare(navigation)}
        />
        {status === 'failed' ? (
          <View style={styles.statusBlock}>
            <Text variant="body">{careFailed}</Text>
            <Button label={tryAgain} tone="outline" onPress={() => dispatch(loadFamily())} />
          </View>
        ) : null}
        {status === 'loading' || status === 'idle' ? (
          <Text variant="body" style={styles.status}>
            {careLoading}
          </Text>
        ) : null}
        {status === 'ready' && first ? (
          <View style={styles.overlap}>
            <MemberCard
              member={first}
              raised
              onSchedule={() => navigation.navigate('Dosage', { memberId: first.id })}
            />
          </View>
        ) : null}
        {status === 'ready' ? (
          <View style={styles.sheet}>
            {rest.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                onSchedule={() => navigation.navigate('Dosage', { memberId: member.id })}
                onEdit={() => navigation.navigate('FamilyMember', { memberId: member.id })}
              />
            ))}
            <View style={styles.infoBox}>
              <View style={styles.infoLine}>
                <Icon name="shield" size={16} color={semantic.textSecondary} />
                <Text variant="caption" color={semantic.textSecondary} style={styles.noteCopy}>
                  {familyPrivacy}
                </Text>
              </View>
              <View style={styles.infoLine}>
                <Icon name="user" size={16} color={semantic.textSecondary} />
                <Text variant="caption" color={semantic.textSecondary} style={styles.noteCopy}>
                  {familyPermission}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </CareScreen>
  );
}

function MemberCard({
  member,
  raised = false,
  onSchedule,
  onEdit,
}: {
  member: FamilyMember;
  raised?: boolean;
  onSchedule: () => void;
  onEdit?: () => void;
}) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const self = member.relation === 'self';
  return (
    <View style={raised ? styles.raised : styles.card}>
      <View style={styles.memberRow}>
        <View
          style={[
            styles.avatar,
            styles.avatarSm,
            { backgroundColor: self ? brand.gold : brand.forest },
          ]}
        >
          <Text variant="button" color={self ? brand.forest : brand.gold}>
            {avatarInitials(member.displayName)}
          </Text>
        </View>
        <View style={styles.memberCopy}>
          <View style={styles.nameRow}>
            <Text variant="filterLabel">{member.displayName}</Text>
            {self ? (
              <View style={styles.weekTag}>
                <Text variant="tag" color={semantic.textAccentStrong}>
                  {youTag}
                </Text>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={editName(member.displayName)}
                onPress={onEdit}
              >
                <Icon name="edit" size={14} color={semantic.textMuted} />
              </Pressable>
            )}
          </View>
          {self ? null : (
            <Text variant="resultSub" color={semantic.textMuted}>
              {relationLabel(member.relation)}
              {member.ageYears === null ? '' : ` · ${member.ageYears} yrs`}
            </Text>
          )}
          <Text variant="resultSub" color={semantic.textMuted}>
            {self ? memberLine(member) : medicineCountLine(member.medicineCount)}
          </Text>
          <View style={styles.chips}>
            {member.conditions.map((id) => (
              <View key={id} style={styles.weekTag}>
                <Text variant="tag" color={semantic.textAccentStrong}>
                  {choiceLabel(id, conditionChoices)}
                </Text>
              </View>
            ))}
            {member.allergies.map((id) => (
              <View key={id} style={[styles.weekTag, { backgroundColor: semantic.dangerMuted }]}>
                <Text variant="tag" color={semantic.danger}>
                  {`Allergy: ${choiceLabel(id, allergyChoices)}`}
                </Text>
              </View>
            ))}
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={scheduleName(member.displayName)}
          onPress={onSchedule}
          style={styles.scheduleBtn}
        >
          <Icon name="pill" size={18} color={semantic.textAccentStrong} />
          <Text variant="button" color={semantic.textAccentStrong}>
            {scheduleLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
