import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Badge, Button, Card, Icon, InfoNote } from '@medmate/base-components';
import { brand } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadFamily } from '../../store/care.slice';
import type { FamilyMember } from '../../types/care';
import {
  allergyChoices,
  avatarInitials,
  choiceLabel,
  conditionChoices,
  memberLine,
  relationLabel,
} from '../../utils/care';
import {
  addFamilyMember,
  careFailed,
  careLoading,
  editName,
  familyHeading,
  familyLead,
  familyPermission,
  familyPrivacy,
  familyTitle,
  scheduleName,
  tryAgain,
  youTag,
} from '../../utils/copy';
import { CareHeader } from '../../components/CareHeader';
import { leaveCare } from '../DosageScreen/DosageScreen';
import { styles } from '../DosageScreen/DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function FamilyScreen() {
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const members = useAppSelector((state) => state.care.family);
  const status = useAppSelector((state) => state.care.familyStatus);

  useEffect(() => {
    void dispatch(loadFamily());
  }, [dispatch]);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top }]}>
        <CareHeader title={familyTitle} subtitle={familyHeading} icon="user" onBack={() => leaveCare(navigation)} />
        {status === 'failed' ? (
          <View style={styles.statusBlock}>
            <Text style={styles.status}>{careFailed}</Text>
            <Button label={tryAgain} tone="outline" onPress={() => dispatch(loadFamily())} />
          </View>
        ) : null}
        {status === 'loading' || status === 'idle' ? <Text style={styles.status}>{careLoading}</Text> : null}
        {status === 'ready' ? (
          <View style={styles.body}>
            <Text style={styles.meta}>{familyLead}</Text>
            {members.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                onSchedule={() => navigation.navigate('Dosage', { memberId: member.id })}
                onEdit={() => navigation.navigate('FamilyMember', { memberId: member.id })}
              />
            ))}
            <Button label={addFamilyMember} icon="plus" onPress={() => navigation.navigate('FamilyMember')} />
            <InfoNote message={familyPrivacy} />
            <View style={styles.weekHead}>
              <Icon name="shield" size={18} color={brand.green} />
              <Text style={styles.meta}>{familyPermission}</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function MemberCard({
  member,
  onSchedule,
  onEdit,
}: {
  member: FamilyMember;
  onSchedule: () => void;
  onEdit: () => void;
}) {
  const self = member.relation === 'self';
  return (
    <Card>
      <View style={styles.weekHead}>
        <Avatar initials={avatarInitials(member.displayName)} size="md" />
        <View style={styles.copy}>
          <Text style={styles.section}>{member.displayName}</Text>
          <Text style={styles.meta}>{self ? youTag : relationLabel(member.relation)}</Text>
          <Text style={styles.meta}>{memberLine(member)}</Text>
        </View>
      </View>
      <View style={styles.chips}>
        {member.conditions.map((id) => (
          <Badge key={id} label={choiceLabel(id, conditionChoices)} tone="neutral" />
        ))}
        {member.allergies.map((id) => (
          <Badge key={id} label={choiceLabel(id, allergyChoices)} tone="warning" />
        ))}
      </View>
      <Button label={scheduleName(member.displayName)} onPress={onSchedule} />
      {self ? null : <Button label={editName(member.displayName)} tone="outline" icon="edit" onPress={onEdit} />}
    </Card>
  );
}
