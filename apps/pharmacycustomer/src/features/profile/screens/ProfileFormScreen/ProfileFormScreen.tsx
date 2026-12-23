import { Button, Icon, Text, TextField, useTheme } from '@medmate/base-components';
import { brand } from '@medmate/theme';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip } from '../../../../shared/components/Chip/Chip';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { formatSignedInPhone } from '../../../../utils/phone';
import { BirthdayField } from '../../../care/components/BirthdayField/BirthdayField';
import { localToday } from '../../../care/utils/birthday';
import { AccountFrame } from '../../components/AccountFrame';
import { useAccountStyles } from '../../components/account.styles';
import { loadProfile, saveProfile } from '../../store/profile.slice';
import type { CustomerProfile } from '../../types/profile';
import { allergyChoices, bloodGroups, genders } from '../../types/profile';
import {
  aboutYou,
  allergiesLabel,
  allergyPlaceholder,
  birthdayHint,
  bloodGroupLabel,
  countryCode,
  dateOfBirth,
  editProfileTitle,
  emailHint,
  emailOptional,
  emailPlaceholder,
  emergencyContact,
  emergencyHint,
  emergencyMobile,
  emergencyName,
  emergencyNamePlaceholder,
  fullName,
  fullNameHint,
  genderLabel,
  healthDetails,
  healthHint,
  mobileLocked,
  noChangesYet,
  saveProfile as saveProfileLabel,
  savedSync,
  tapToClear,
  verifiedLabel,
} from '../../utils/copy';
import {
  ageLabel,
  ageYears,
  allergyLabel,
  draftFrom,
  draftsMatch,
  emergencyShown,
  genderLabel as genderName,
  profileInitials,
  profileInput,
  toggleAllergy,
  toggleBlood,
  toggleGender,
} from '../../utils/profile';

export function ProfileFormScreen({
  onBack,
  onPrivacy,
}: {
  onBack: () => void;
  onPrivacy: () => void;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const saved = useAppSelector((state) => state.profile.profile);
  const saving = useAppSelector((state) => state.profile.saving);
  const saveError = useAppSelector((state) => state.profile.saveError);
  const phone = session?.account.phone ?? '';
  const base = saved ?? blankProfile(session?.account.displayName ?? '');
  const [draft, setDraft] = useState(() => draftFrom(base));
  const today = localToday();
  const years = ageLabel(ageYears(draft.birthday || null, today));
  const dirty = !draftsMatch(draft, draftFrom(base));

  useEffect(() => {
    if (saved === null) void dispatch(loadProfile());
  }, [dispatch, saved]);

  useEffect(() => {
    if (saved) setDraft(draftFrom(saved));
  }, [saved]);

  const name = draft.displayName.trim() || base.displayName;

  return (
    <AccountFrame
      title={editProfileTitle}
      onBack={onBack}
      header={
        <View style={styles.headerCopy}>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Text variant="title2" color={brand.forest}>
                {profileInitials(name) || 'P'}
              </Text>
            </View>
            <View style={styles.identityCopy}>
              {name ? (
                <Text variant="title2" color={semantic.textOnBrand}>
                  {name}
                </Text>
              ) : null}
              <View style={styles.phoneRow}>
                <Text variant="footnote" color={semantic.textOnBrand}>
                  {formatSignedInPhone(phone)}
                </Text>
                <Icon name="check" size={14} color={brand.gold} />
                <Text variant="caption1" color={brand.gold}>
                  {verifiedLabel}
                </Text>
              </View>
              {years ? (
                <Text variant="caption1" color={semantic.textOnBrand}>
                  {years}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      }
      footer={
        <Button
          label={dirty ? saveProfileLabel : noChangesYet}
          tone={dirty ? 'filled' : 'muted'}
          disabled={!dirty || saving}
          onPress={() => void dispatch(saveProfile(profileInput(draft)))}
        />
      }
    >
      <View style={styles.raised}>
        <Text variant="headline">{aboutYou}</Text>
        <TextField
          label={fullName}
          value={draft.displayName}
          onChangeText={(displayName) => setDraft({ ...draft, displayName })}
        />
        <Text variant="caption1" color={semantic.textMuted}>
          {fullNameHint}
        </Text>
        <TextField
          label={emailOptional}
          value={draft.email}
          placeholder={emailPlaceholder}
          keyboardType="email-address"
          autoCapitalize="none"
          onChangeText={(email) => setDraft({ ...draft, email })}
        />
        <Text variant="caption1" color={semantic.textMuted}>
          {emailHint}
        </Text>
        <BirthdayField
          label={dateOfBirth}
          value={draft.birthday}
          onChange={(birthday) => setDraft({ ...draft, birthday })}
        />
        <Text variant="caption1" color={semantic.textMuted}>
          {birthdayHint}
        </Text>
        <Text variant="footnoteEmphasized">{genderLabel}</Text>
        <View style={styles.chips}>
          {genders.map((gender) => (
            <Chip
              key={gender}
              label={genderName(gender)}
              selected={draft.gender === gender}
              onPress={() => setDraft({ ...draft, gender: toggleGender(draft.gender, gender) })}
            />
          ))}
        </View>
        <View style={styles.note}>
          <Icon name="phone" size={16} color={semantic.textAccentStrong} />
          <Text variant="footnote" color={semantic.textAccentStrong} style={styles.noteCopy}>
            {mobileLocked(formatSignedInPhone(phone))}
          </Text>
        </View>
      </View>
      <View style={styles.card}>
        <Text variant="headline">{healthDetails}</Text>
        <Text variant="caption1" color={semantic.textMuted}>
          {healthHint}
        </Text>
        <Text variant="footnoteEmphasized">{bloodGroupLabel}</Text>
        <View style={styles.chips}>
          {bloodGroups.map((group) => (
            <Chip
              key={group}
              label={group}
              selected={draft.bloodGroup === group}
              onPress={() =>
                setDraft({ ...draft, bloodGroup: toggleBlood(draft.bloodGroup, group) })
              }
            />
          ))}
        </View>
        <Text variant="caption1" color={semantic.textMuted}>
          {tapToClear}
        </Text>
        <Text variant="footnoteEmphasized">{allergiesLabel}</Text>
        <View style={styles.chips}>
          {allergyChoices.map((allergy) => (
            <Chip
              key={allergy}
              label={allergyLabel(allergy)}
              selected={draft.allergies.includes(allergy)}
              onPress={() =>
                setDraft({ ...draft, allergies: toggleAllergy(draft.allergies, allergy) })
              }
            />
          ))}
        </View>
        <TextField
          label={allergyPlaceholder}
          value={draft.allergyNote}
          placeholder={allergyPlaceholder}
          onChangeText={(allergyNote) => setDraft({ ...draft, allergyNote })}
        />
      </View>
      <View style={styles.card}>
        <Text variant="headline">{emergencyContact}</Text>
        <Text variant="caption1" color={semantic.textMuted}>
          {emergencyHint}
        </Text>
        <TextField
          label={emergencyName}
          value={draft.emergencyName}
          placeholder={emergencyNamePlaceholder}
          onChangeText={(value) => setDraft({ ...draft, emergencyName: value })}
        />
        <View style={styles.phoneLine}>
          <Text variant="body">{countryCode}</Text>
          <View style={{ flex: 1 }}>
            <TextField
              label={emergencyMobile}
              value={emergencyShown(draft.emergencyPhone)}
              placeholder="98450 12345"
              keyboardType="phone-pad"
              onChangeText={(value) =>
                setDraft({ ...draft, emergencyPhone: value.replace(/\D/g, '').slice(0, 10) })
              }
            />
          </View>
        </View>
      </View>
      {saveError ? (
        <Text variant="footnote" color={semantic.danger}>
          {saveError}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={savedSync}
        onPress={onPrivacy}
        style={styles.row}
      >
        <Icon name="shield" size={16} color={semantic.text} />
        <Text variant="footnote">{savedSync}</Text>
      </Pressable>
    </AccountFrame>
  );
}

function blankProfile(displayName: string): CustomerProfile {
  return {
    displayName,
    email: null,
    birthday: null,
    gender: null,
    bloodGroup: null,
    allergies: [],
    allergyNote: null,
    emergencyName: null,
    emergencyPhone: null,
  };
}
