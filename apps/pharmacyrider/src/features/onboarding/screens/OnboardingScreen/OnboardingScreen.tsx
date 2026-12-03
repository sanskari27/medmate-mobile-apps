import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Checkbox, Icon, Text, TextField } from '@medmate/base-components';
import { brand, gold, neutral, semantic } from '@medmate/theme';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
import { errorDetail } from '../../../../services/api/problem';
import { readCurrentPin } from '../../../../services/location/current-pin';
import { nationalDigits } from '../../../auth/utils/phone';
import { createProfileApi, type ProfileApi } from '../../api/profile.api';
import type { RiderProfile } from '../../types/profile';
import {
  aboutIssue,
  aboutFrom,
  bankFrom,
  bankIssue,
  formatDob,
  identityFrom,
  identityIssue,
  resumeStep,
  visibleIssue,
  type AboutDraft,
  type BankDraft,
  type IdentityDraft,
  type StepIndex,
} from '../../utils/draft';
import { stepPayload } from '../../utils/payload';
import { takeSelfie } from '../../utils/selfie';
import {
  aadhaarHint,
  aadhaarLabel,
  aadhaarTitle,
  aboutTitle,
  acceptLabel,
  accountLabel,
  addSelfieLabel,
  agreeLabel,
  agreedLabel,
  approvedBody,
  approvedTitle,
  backLabel,
  bankCardTitle,
  bankKindLabel,
  bankTitle,
  cameraDenied,
  consentHint,
  consentTitle,
  continueLabel,
  dobHint,
  dobLabel,
  dobPlaceholder,
  emergencyHint,
  emergencyLabel,
  helpBody,
  helpLabel,
  holderLabel,
  identityIntro,
  identityTitle,
  ifscLabel,
  loadError,
  loadingLabel,
  nameLabel,
  paidBody,
  paidTitle,
  panHint,
  panLabel,
  panTitle,
  policeWait,
  policeWhy,
  privacyNote,
  referralHint,
  referralLabel,
  referralPlaceholder,
  rejectedTitle,
  retryLabel,
  selfieAddedLabel,
  selfieHint,
  selfieTitle,
  stepCaption,
  stepCount,
  submittedBody,
  submittedTitle,
  updateLabel,
  upiKindLabel,
  upiLabel,
  upiPlaceholder,
} from '../../utils/copy';
import { onboardingStyles as styles } from './OnboardingScreen.styles';

const blankAbout: AboutDraft = { name: '', dob: '', emergency: '', referral: '' };
const blankIdentity: IdentityDraft = { aadhaar: '', pan: '', policeConsent: false, selfieUri: null };
const blankBank: BankDraft = {
  kind: 'bank',
  accountHolder: '',
  accountNumber: '',
  ifsc: '',
  upiId: '',
  accepted: false,
};

export type OnboardingFlowProps = {
  token: string;
  api: ProfileApi;
  today?: Date;
};

export function OnboardingScreen() {
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? '');
  const api = useMemo(() => createProfileApi(configuredApiBaseUrl()), []);
  return <OnboardingFlow token={token} api={api} />;
}

export function OnboardingFlow({ token, api, today }: OnboardingFlowProps) {
  const insets = useSafeAreaInsets();
  const clock = useMemo(() => today ?? new Date(), [today]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [about, setAbout] = useState(blankAbout);
  const [identity, setIdentity] = useState(blankIdentity);
  const [bank, setBank] = useState(blankBank);
  const [step, setStep] = useState<StepIndex>(0);
  const [editing, setEditing] = useState(false);
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let live = true;
    setPhase('loading');
    api.read(token).then(
      (next) => {
        if (!live) return;
        setProfile(next);
        setAbout(aboutFrom(next));
        setIdentity(identityFrom(next));
        setBank(bankFrom(next));
        setStep(resumeStep(next, clock));
        setEditing(false);
        setError(null);
        setPhase('ready');
      },
      () => {
        if (!live) return;
        setPhase('error');
      },
    );
    return () => {
      live = false;
    };
  }, [api, token, reloadKey, clock]);

  const selfieOnFile = (profile?.photoCount ?? 0) > 0;
  const issue =
    step === 0
      ? aboutIssue(about, clock)
      : step === 1
        ? identityIssue(identity, selfieOnFile)
        : bankIssue(bank);
  const shownIssue = visibleIssue(issue);
  const title = step === 0 ? aboutTitle : step === 1 ? identityTitle : bankTitle;
  const showForm =
    profile !== null &&
    (profile.verificationStatus === 'incomplete' || (profile.verificationStatus === 'rejected' && editing));

  async function addPhoto() {
    const shot = await takeSelfie();
    if (shot.kind === 'denied') {
      setError(cameraDenied);
      return;
    }
    if (shot.kind === 'photo') {
      setError(null);
      setIdentity((current) => ({ ...current, selfieUri: shot.file.uri }));
    }
  }

  async function next() {
    const current = profile as RiderProfile;
    setBusy(true);
    setError(null);
    try {
      const pin = step === 1 && identity.selfieUri ? await readCurrentPin() : null;
      const saved = await api.save(token, stepPayload(step, about, identity, bank, current, pin));
      setProfile(saved);
      setAbout(aboutFrom(saved));
      setIdentity((current) => ({ ...identityFrom(saved), selfieUri: current.selfieUri }));
      setBank(bankFrom(saved));
      if (saved.verificationStatus === 'pending' || saved.verificationStatus === 'approved') {
        setEditing(false);
      } else if (step < 2) {
        setStep((step + 1) as StepIndex);
      }
    } catch (caught) {
      setError(errorDetail(caught));
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'loading') {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <Text variant="body" color={semantic.textMuted}>
          {loadingLabel}
        </Text>
      </View>
    );
  }

  if (phase === 'error' || !profile) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <Text variant="body">{loadError}</Text>
        <Button label={retryLabel} tone="forest" onPress={() => setReloadKey((value) => value + 1)} />
      </View>
    );
  }

  if (!showForm) {
    return (
      <View style={[styles.status, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <Text variant="title2">{statusTitle(profile)}</Text>
        <Text variant="body" color={semantic.textSecondary}>
          {statusBody(profile)}
        </Text>
        {profile.verificationStatus === 'rejected' ? (
          <Button label={updateLabel} tone="forest" onPress={() => setEditing(true)} />
        ) : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar style="dark" />
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            accessibilityState={{ disabled: step === 0 }}
            disabled={step === 0}
            onPress={() => setStep((step - 1) as StepIndex)}
            style={styles.back}
          >
            <Icon name="chev-l" size={22} color={step === 0 ? neutral.faint : neutral.ink} />
          </Pressable>
          <View style={styles.titles}>
            <Text variant="title2">{title}</Text>
            <Text variant="footnote" color={semantic.textMuted}>
              {stepCaption(step)}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={helpLabel}
            onPress={() => setHelp((open) => !open)}
            style={styles.help}
          >
            <Text variant="headline" color={brand.green}>
              {helpLabel}
            </Text>
          </Pressable>
        </View>
        {help ? (
          <View style={styles.helpBody}>
            <Text variant="footnote" color={semantic.textSecondary}>
              {helpBody}
            </Text>
          </View>
        ) : null}
        <View style={styles.track} accessibilityLabel={stepCaption(step)}>
          <View style={[styles.fill, { width: `${((step + 1) / stepCount) * 100}%` }]} />
        </View>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 0 ? (
          <AboutStep about={about} onChange={setAbout} />
        ) : step === 1 ? (
          <IdentityStep
            identity={identity}
            lockedAadhaar={Boolean(profile.aadhaarNumber)}
            lockedPan={Boolean(profile.panNumber)}
            selfieOnFile={selfieOnFile}
            onChange={setIdentity}
            onPhoto={() => void addPhoto()}
          />
        ) : (
          <BankStep bank={bank} onChange={setBank} />
        )}
        {shownIssue ? (
          <Text variant="footnote" color={semantic.danger}>
            {shownIssue}
          </Text>
        ) : null}
        {error ? (
          <Text variant="footnote" color={semantic.danger}>
            {error}
          </Text>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Button
          label={continueLabel}
          tone="forest"
          size="large"
          chevron
          disabled={issue !== null || busy}
          onPress={() => void next()}
          style={{ alignSelf: 'stretch' }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function statusTitle(profile: RiderProfile): string {
  if (profile.verificationStatus === 'approved') return approvedTitle;
  if (profile.verificationStatus === 'rejected') return rejectedTitle;
  return submittedTitle;
}

function statusBody(profile: RiderProfile): string {
  if (profile.verificationStatus === 'approved') return approvedBody;
  if (profile.verificationStatus === 'rejected') {
    return profile.reviewComment ?? 'Update the details and submit again.';
  }
  return submittedBody;
}

function AboutStep({ about, onChange }: { about: AboutDraft; onChange: (next: AboutDraft) => void }) {
  return (
    <>
      <TextField
        label={nameLabel}
        value={about.name}
        onChangeText={(name) => onChange({ ...about, name })}
      />
      <View style={styles.field}>
        <TextField
          label={dobLabel}
          value={about.dob}
          placeholder={dobPlaceholder}
          keyboardType="number-pad"
          onChangeText={(dob) => onChange({ ...about, dob: formatDob(dob) })}
        />
        <Text variant="footnote" color={semantic.textMuted}>
          {dobHint}
        </Text>
      </View>
      <View style={styles.field}>
        <View style={styles.prefixRow}>
          <View style={styles.prefix}>
            <Text variant="body">+91</Text>
          </View>
          <View style={styles.prefixField}>
            <TextField
              label={emergencyLabel}
              value={about.emergency}
              keyboardType="number-pad"
              onChangeText={(emergency) => onChange({ ...about, emergency: nationalDigits(emergency) })}
            />
          </View>
        </View>
        <Text variant="footnote" color={semantic.textMuted}>
          {emergencyHint}
        </Text>
      </View>
      <View style={styles.field}>
        <TextField
          label={referralLabel}
          value={about.referral}
          placeholder={referralPlaceholder}
          autoCapitalize="characters"
          onChangeText={(referral) => onChange({ ...about, referral })}
        />
        <Text variant="footnote" color={semantic.textMuted}>
          {referralHint}
        </Text>
      </View>
    </>
  );
}

function IdentityStep({
  identity,
  lockedAadhaar,
  lockedPan,
  selfieOnFile,
  onChange,
  onPhoto,
}: {
  identity: IdentityDraft;
  lockedAadhaar: boolean;
  lockedPan: boolean;
  selfieOnFile: boolean;
  onChange: (next: IdentityDraft) => void;
  onPhoto: () => void;
}) {
  const selfieLabel = selfieOnFile || identity.selfieUri ? selfieAddedLabel : addSelfieLabel;
  return (
    <>
      <Text variant="subheadline" color={semantic.textSecondary}>
        {identityIntro}
      </Text>
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.iconTile}>
            <Icon name="id" size={18} color={brand.green} />
          </View>
          <View style={styles.cardCopy}>
            <Text variant="headline">{aadhaarTitle}</Text>
            <Text variant="footnote" color={semantic.textMuted}>
              {aadhaarHint}
            </Text>
          </View>
        </View>
        <TextField
          label={aadhaarLabel}
          value={identity.aadhaar}
          keyboardType="number-pad"
          disabled={lockedAadhaar}
          onChangeText={(aadhaar) => onChange({ ...identity, aadhaar: aadhaar.replace(/\D/g, '').slice(0, 12) })}
        />
      </View>
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.iconTile}>
            <Icon name="card" size={18} color={brand.green} />
          </View>
          <View style={styles.cardCopy}>
            <Text variant="headline">{panTitle}</Text>
            <Text variant="footnote" color={semantic.textMuted}>
              {panHint}
            </Text>
          </View>
        </View>
        <TextField
          label={panLabel}
          value={identity.pan}
          autoCapitalize="characters"
          disabled={lockedPan}
          onChangeText={(pan) => onChange({ ...identity, pan: pan.toUpperCase().slice(0, 10) })}
        />
      </View>
      <View style={styles.note}>
        <Icon name="shield" size={16} color={semantic.textMuted} />
        <Text variant="footnote" color={semantic.textMuted}>
          {privacyNote}
        </Text>
      </View>
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.iconTile}>
            <Icon name="camera" size={18} color={brand.green} />
          </View>
          <View style={styles.cardCopy}>
            <Text variant="headline">{selfieTitle}</Text>
            <Text variant="footnote" color={semantic.textMuted}>
              {selfieHint}
            </Text>
          </View>
          <Button
            label={selfieLabel}
            tone="mint"
            disabled={selfieOnFile || Boolean(identity.selfieUri)}
            onPress={onPhoto}
          />
        </View>
      </View>
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.iconTile}>
            <Icon name="shield" size={18} color={brand.green} />
          </View>
          <View style={styles.cardCopy}>
            <Text variant="headline">{consentTitle}</Text>
            <Text variant="footnote" color={semantic.textMuted}>
              {consentHint}
            </Text>
          </View>
          <Button
            label={identity.policeConsent ? agreedLabel : agreeLabel}
            tone={identity.policeConsent ? 'forest' : 'mint'}
            onPress={() => onChange({ ...identity, policeConsent: !identity.policeConsent })}
          />
        </View>
      </View>
      <View style={styles.note}>
        <Icon name="clock" size={16} color={semantic.textMuted} />
        <Text variant="footnote" color={semantic.textMuted}>
          {policeWait}
        </Text>
      </View>
      <View style={styles.note}>
        <Icon name="heart" size={16} color={semantic.textMuted} />
        <Text variant="footnote" color={semantic.textMuted}>
          {policeWhy}
        </Text>
      </View>
    </>
  );
}

function BankStep({ bank, onChange }: { bank: BankDraft; onChange: (next: BankDraft) => void }) {
  return (
    <>
      <View style={styles.card}>
        <Text variant="headline">{bankCardTitle}</Text>
        <View style={styles.kinds}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={bankKindLabel}
            accessibilityState={{ selected: bank.kind === 'bank' }}
            onPress={() => onChange({ ...bank, kind: 'bank' })}
            style={[styles.kind, bank.kind === 'bank' ? styles.kindOn : null]}
          >
            <Text variant="footnote" color={brand.green}>
              {bankKindLabel}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={upiKindLabel}
            accessibilityState={{ selected: bank.kind === 'upi' }}
            onPress={() => onChange({ ...bank, kind: 'upi' })}
            style={[styles.kind, bank.kind === 'upi' ? styles.kindOn : null]}
          >
            <Text variant="footnote" color={brand.green}>
              {upiKindLabel}
            </Text>
          </Pressable>
        </View>
        {bank.kind === 'bank' ? (
          <>
            <TextField
              label={holderLabel}
              value={bank.accountHolder}
              onChangeText={(accountHolder) => onChange({ ...bank, accountHolder })}
            />
            <TextField
              label={accountLabel}
              value={bank.accountNumber}
              keyboardType="number-pad"
              onChangeText={(accountNumber) =>
                onChange({ ...bank, accountNumber: accountNumber.replace(/\D/g, '').slice(0, 18) })
              }
            />
            <TextField
              label={ifscLabel}
              value={bank.ifsc}
              autoCapitalize="characters"
              onChangeText={(ifsc) => onChange({ ...bank, ifsc: ifsc.toUpperCase().slice(0, 11) })}
            />
          </>
        ) : (
          <TextField
            label={upiLabel}
            value={bank.upiId}
            placeholder={upiPlaceholder}
            autoCapitalize="none"
            onChangeText={(upiId) => onChange({ ...bank, upiId })}
          />
        )}
        <Checkbox
          label={acceptLabel}
          checked={bank.accepted}
          onChange={(accepted) => onChange({ ...bank, accepted })}
        />
      </View>
      <View style={styles.monday}>
        <Text variant="headline" color={gold.ink}>
          {paidTitle}
        </Text>
        <Text variant="footnote" color={gold.ink}>
          {paidBody}
        </Text>
      </View>
    </>
  );
}
