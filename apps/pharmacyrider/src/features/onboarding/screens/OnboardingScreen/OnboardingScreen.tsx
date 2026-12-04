import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Checkbox,
  ChoiceTile,
  Icon,
  Modal,
  Text,
  TextField,
} from '@medmate/base-components';
import { brand, gold, mint, semantic, spacing } from '@medmate/theme';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
import { errorDetail } from '../../../../services/api/problem';
import { readCurrentPin } from '../../../../services/location/current-pin';
import { nationalDigits } from '../../../auth/utils/phone';
import { DobField } from '../../components/DobField/DobField';
import { createProfileApi, type ProfileApi } from '../../api/profile.api';
import type { RiderProfile } from '../../types/profile';
import {
  aboutIssue,
  aboutFrom,
  bankFrom,
  bankIssue,
  identityFrom,
  identityIssue,
  mergeAbout,
  mergeBank,
  mergeIdentity,
  keptOnFile,
  photoMax,
  photoMin,
  profileGap,
  resumeStep,
  withDocument,
  type AboutDraft,
  type BankDraft,
  type DocumentSlot,
  type IdentityDraft,
  type StepIndex,
} from '../../utils/draft';
import { stepPayload } from '../../utils/payload';
import { takeDocument, takeSelfie, type DocumentSource } from '../../utils/selfie';
import {
  aadhaarHint,
  aadhaarLabel,
  aadhaarTitle,
  aboutTitle,
  acceptLabel,
  accountLabel,
  actionLabel,
  addSelfieLabel,
  agreeLabel,
  agreedLabel,
  backLabel,
  bankCardTitle,
  bankKindLabel,
  bankTitle,
  attachDocumentLabel,
  cameraDenied,
  documentAddedLabel,
  updateDocumentLabel,
  consentHint,
  consentTitle,
  dobHint,
  dobLabel,
  emailHint,
  emailLabel,
  emailPlaceholder,
  emergencyHint,
  emergencyLabel,
  helpBody,
  helpLabel,
  holderLabel,
  identityTitle,
  ifscLabel,
  insuranceHint,
  insuranceTitle,
  licenceHint,
  licenceTitle,
  loadError,
  locationDenied,
  loadingLabel,
  nameLabel,
  needsTitle,
  nextHint,
  paidBody,
  paidTitle,
  panHint,
  panLabel,
  panTitle,
  policeWait,
  policeWhy,
  photoPlaceLabel,
  photosOnFileLabel,
  privacyNote,
  rcHint,
  rcTitle,
  referralHint,
  referralLabel,
  referralPlaceholder,
  rejectedBody,
  rejectedEyebrow,
  rejectedFallback,
  rejectedTitle,
  removePhotoLabel,
  retryLabel,
  reviewLabel,
  selfieAddedLabel,
  selfieHint,
  selfieTitle,
  stepBody,
  stepCaption,
  stepNames,
  stepNeeds,
  takePhotoHint,
  takePhotoLabel,
  uploadHint,
  uploadLabel,
  updateLabel,
  upiKindLabel,
  upiLabel,
  upiPlaceholder,
} from '../../utils/copy';
import { DashboardScreen } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { VerificationScreen } from '../../../verification/screens/VerificationScreen';
import { onboardingStyles as styles } from './OnboardingScreen.styles';

const blankAbout: AboutDraft = { name: '', email: '', dob: '', emergency: '', referral: '' };
const blankIdentity: IdentityDraft = {
  aadhaar: '',
  pan: '',
  aadhaarDocument: null,
  panDocument: null,
  drivingLicenceDocument: null,
  rcDocument: null,
  insuranceDocument: null,
  policeConsent: false,
  photos: [],
};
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
  const [documentSlot, setDocumentSlot] = useState<DocumentSlot | null>(null);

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

  const onFile = {
    aadhaarDocument: profile?.aadhaarDocument ?? false,
    panDocument: profile?.panDocument ?? false,
    drivingLicenceDocument: profile?.drivingLicenceDocument ?? false,
    rcDocument: profile?.rcDocument ?? false,
    insuranceDocument: profile?.insuranceDocument ?? false,
    photoCount: profile?.photoCount ?? 0,
  };
  const issue =
    step === 0
      ? aboutIssue(about, clock)
      : step === 1
        ? identityIssue(identity, onFile)
        : bankIssue(bank);
  const shownIssue = issue;
  const title = step === 0 ? aboutTitle : step === 1 ? identityTitle : bankTitle;
  const gap = profile ? profileGap(about, identity, bank, onFile, clock) : null;

  async function addDocument(slot: DocumentSlot, source: DocumentSource) {
    const shot = await takeDocument(source);
    if (shot.kind === 'denied') {
      setError(cameraDenied);
      return;
    }
    if (shot.kind !== 'photo') return;
    setError(null);
    setIdentity((current) => withDocument(current, slot, shot.file));
  }

  async function addPhoto() {
    const shot = await takeSelfie();
    if (shot.kind === 'denied') {
      setError(cameraDenied);
      return;
    }
    if (shot.kind !== 'photo') return;
    const pin = await readCurrentPin();
    if (!pin) {
      setError(locationDenied);
      return;
    }
    setError(null);
    setIdentity((current) => ({
      ...current,
      photos: [
        ...current.photos,
        { file: shot.file, latitude: pin.latitude, longitude: pin.longitude },
      ],
    }));
  }

  async function next() {
    const blocked = step === 2 ? profileGap(about, identity, bank, onFile, clock) : null;
    if (issue || blocked) {
      if (blocked) setStep(blocked.step);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const saved = await api.save(token, stepPayload(step, about, identity, bank));
      const aboutAfter = mergeAbout(about, saved);
      const identityAfter = mergeIdentity(identity, saved);
      const bankAfter = mergeBank(bank, saved);
      const filesAfter = keptOnFile(onFile, saved);
      const remaining = profileGap(aboutAfter, identityAfter, bankAfter, filesAfter, clock);
      setProfile(saved);
      setAbout(aboutAfter);
      setIdentity(identityAfter);
      setBank(bankAfter);
      const accepted =
        (saved.verificationStatus === 'pending' || saved.verificationStatus === 'approved') &&
        remaining === null;
      if (accepted) {
        setEditing(false);
      } else if (step < 2) {
        setStep((step + 1) as StepIndex);
      } else if (remaining) {
        setStep(remaining.step);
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
        <StatusBar style="light" />
        <Text variant="body" color={semantic.textOnBrand} style={styles.centerCopy}>
          {loadingLabel}
        </Text>
      </View>
    );
  }

  if (phase === 'error' || !profile) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <StatusBar style="light" />
        <Text variant="title3" color={semantic.textOnBrand} style={styles.centerCopy}>
          {loadError}
        </Text>
        <Button label={retryLabel} tone="gold" onPress={() => setReloadKey((value) => value + 1)} />
      </View>
    );
  }

  if (profile.verificationStatus === 'approved') {
    return <DashboardScreen name={profile.name} />;
  }

  if (profile.verificationStatus === 'pending' && gap === null) {
    return <VerificationScreen />;
  }

  if (profile.verificationStatus === 'rejected' && !editing) {
    return (
      <StatusView
        profile={profile}
        top={insets.top}
        bottom={insets.bottom}
        onEdit={() => {
          setStep(0);
          setEditing(true);
        }}
      />
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar style="light" />
      <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          accessibilityState={{ disabled: step === 0 }}
          disabled={step === 0}
          onPress={() => setStep((step - 1) as StepIndex)}
          style={styles.back}
        >
          <Icon name="chev-l" size={20} color={step === 0 ? mint[300] : semantic.textOnBrand} />
        </Pressable>
        <Text variant="footnoteEmphasized" color={semantic.textOnBrand}>
          {stepCaption(step)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={helpLabel}
          onPress={() => setHelp((open) => !open)}
          style={styles.help}
        >
          <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
            {helpLabel}
          </Text>
        </Pressable>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollPage}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <StepRail step={step} />
          <View style={styles.heading}>
            <Text variant="title1" color={semantic.textOnBrand}>
              {title}
            </Text>
            <Text variant="subheadline" color={mint[200]}>
              {stepBody(step)}
            </Text>
          </View>
        </View>
        <View style={styles.sheetBody}>
          {help ? (
            <View style={styles.helpBody}>
              <Text variant="footnote" color={gold.ink}>
                {helpBody}
              </Text>
            </View>
          ) : null}
          <Needs step={step} />
          {step === 0 ? (
            <AboutStep about={about} today={clock} onChange={setAbout} />
          ) : step === 1 ? (
            <IdentityStep
              identity={identity}
              aadhaarOnFile={onFile.aadhaarDocument}
              panOnFile={onFile.panDocument}
              licenceOnFile={onFile.drivingLicenceDocument}
              rcOnFile={onFile.rcDocument}
              insuranceOnFile={onFile.insuranceDocument}
              photoCount={onFile.photoCount}
              onChange={setIdentity}
              onAttach={setDocumentSlot}
              onPhoto={() => void addPhoto()}
            />
          ) : (
            <BankStep bank={bank} onChange={setBank} />
          )}
          <Text variant="footnote" color={semantic.textSecondary}>
            {nextHint(step)}
          </Text>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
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
        <Button
          label={actionLabel(step)}
          tone="forest"
          size="large"
          chevron
          disabled={busy}
          onPress={() => void next()}
          style={{ alignSelf: 'stretch' }}
        />
      </View>
      {documentSlot ? (
        <DocumentPicker
          onClose={() => setDocumentSlot(null)}
          onPick={(source) => {
            const slot = documentSlot;
            setDocumentSlot(null);
            void addDocument(slot, source);
          }}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

function DocumentPicker({
  onClose,
  onPick,
}: {
  onClose: () => void;
  onPick: (source: DocumentSource) => void;
}) {
  return (
    <Modal visible title={attachDocumentLabel} onClose={onClose}>
      <View style={styles.docChoices}>
        <ChoiceTile
          label={takePhotoLabel}
          description={takePhotoHint}
          selected={false}
          onPress={() => onPick('camera')}
        />
        <ChoiceTile
          label={uploadLabel}
          description={uploadHint}
          selected={false}
          onPress={() => onPick('library')}
        />
      </View>
    </Modal>
  );
}

function StepRail({ step }: { step: StepIndex }) {
  return (
    <View style={styles.rail} accessibilityLabel={stepCaption(step)}>
      {stepNames.map((name, index) => {
        const on = index <= step;
        return (
          <View key={name} style={index === 0 ? styles.railSlot : styles.railSlotGrow}>
            {index > 0 ? <View style={[styles.railBar, on ? styles.railBarOn : null]} /> : null}
            <View style={styles.railStep} accessibilityState={{ selected: index === step }}>
              <View style={[styles.railMark, on ? styles.railMarkOn : null]}>
                {index < step ? (
                  <Icon name="check" size={12} color={brand.forest} />
                ) : (
                  <Text variant="caption2" color={on ? brand.forest : mint[200]}>
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text variant="caption1" color={on ? semantic.textOnBrand : mint[300]}>
                {name}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Needs({ step }: { step: StepIndex }) {
  return (
    <View style={styles.needs}>
      <Text variant="footnoteEmphasized">{needsTitle}</Text>
      {stepNeeds(step).map((line) => (
        <View key={line} style={styles.needRow}>
          <Icon name="check" size={16} color={brand.green} />
          <Text variant="footnote" color={semantic.textSecondary} style={styles.needCopy}>
            {line}
          </Text>
        </View>
      ))}
    </View>
  );
}

function StatusView({
  profile,
  top,
  bottom,
  onEdit,
}: {
  profile: RiderProfile;
  top: number;
  bottom: number;
  onEdit: () => void;
}) {
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: top + spacing.md }]}>
        <Text variant="eyebrow" color={brand.gold}>
          {rejectedEyebrow}
        </Text>
        <Text variant="title1" color={semantic.textOnBrand}>
          {rejectedTitle}
        </Text>
      </View>
      <View style={styles.sheet}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(bottom, 16) }]}
        >
          <View style={styles.statusBody}>
            <View style={[styles.statusIcon, styles.statusIconWarn]}>
              <Icon name="alert" size={26} color={semantic.danger} />
            </View>
            <Text variant="body" color={semantic.textSecondary}>
              {rejectedBody}
            </Text>
            <View style={styles.review}>
              <Text variant="footnoteEmphasized" color={semantic.danger}>
                {reviewLabel}
              </Text>
              <Text variant="body" color={semantic.text}>
                {profile.reviewComment ?? rejectedFallback}
              </Text>
            </View>
            <Button
              label={updateLabel}
              tone="forest"
              size="large"
              onPress={onEdit}
              style={{ alignSelf: 'stretch' }}
            />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

function AboutStep({
  about,
  today,
  onChange,
}: {
  about: AboutDraft;
  today: Date;
  onChange: (next: AboutDraft) => void;
}) {
  return (
    <>
      <TextField
        label={nameLabel}
        value={about.name}
        onChangeText={(name) => onChange({ ...about, name })}
      />
      <View style={styles.field}>
        <TextField
          label={emailLabel}
          value={about.email}
          placeholder={emailPlaceholder}
          keyboardType="email-address"
          autoCapitalize="none"
          onChangeText={(email) => onChange({ ...about, email })}
        />
        <Text variant="footnote" color={semantic.textMuted}>
          {emailHint}
        </Text>
      </View>
      <View style={styles.field}>
        <DobField
          label={dobLabel}
          value={about.dob}
          today={today}
          onChange={(dob) => onChange({ ...about, dob })}
        />
        <Text variant="footnote" color={semantic.textMuted}>
          {dobHint}
        </Text>
      </View>
      <View style={styles.field}>
        <Text variant="caption1" color={semantic.textSecondary}>
          {emergencyLabel}
        </Text>
        <View style={styles.phoneBox}>
          <Text variant="subheadline">+91</Text>
          <View style={styles.phoneRule} />
          <TextInput
            accessibilityLabel={emergencyLabel}
            value={about.emergency}
            keyboardType="number-pad"
            placeholderTextColor={semantic.textFaint}
            onChangeText={(emergency) =>
              onChange({ ...about, emergency: nationalDigits(emergency) })
            }
            style={styles.phoneInput}
          />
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

function PhotoCard({
  icon,
  title,
  hint,
  added,
  onAttach,
}: {
  icon: 'id' | 'scooter' | 'shield';
  title: string;
  hint: string;
  added: boolean;
  onAttach: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.iconTile}>
          <Icon name={icon} size={18} color={brand.green} />
        </View>
        <View style={styles.cardCopy}>
          <Text variant="headline">{title}</Text>
          <Text variant="footnote" color={semantic.textMuted}>
            {hint}
          </Text>
        </View>
      </View>
      <DocumentRow added={added} onAttach={onAttach} />
    </View>
  );
}

function DocumentRow({ added, onAttach }: { added: boolean; onAttach: () => void }) {
  return (
    <View style={styles.docRow}>
      {added ? (
        <Text variant="footnote" color={brand.green}>
          {documentAddedLabel}
        </Text>
      ) : null}
      <Button
        label={added ? updateDocumentLabel : attachDocumentLabel}
        tone="mint"
        onPress={onAttach}
        style={styles.docAction}
      />
    </View>
  );
}

function IdentityStep({
  identity,
  aadhaarOnFile,
  panOnFile,
  licenceOnFile,
  rcOnFile,
  insuranceOnFile,
  photoCount,
  onChange,
  onAttach,
  onPhoto,
}: {
  identity: IdentityDraft;
  aadhaarOnFile: boolean;
  panOnFile: boolean;
  licenceOnFile: boolean;
  rcOnFile: boolean;
  insuranceOnFile: boolean;
  photoCount: number;
  onChange: (next: IdentityDraft) => void;
  onAttach: (slot: DocumentSlot) => void;
  onPhoto: () => void;
}) {
  const photoTotal = photoCount + identity.photos.length;
  return (
    <>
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
          onChangeText={(aadhaar) =>
            onChange({ ...identity, aadhaar: aadhaar.replace(/\D/g, '').slice(0, 12) })
          }
        />
        <DocumentRow
          added={aadhaarOnFile || identity.aadhaarDocument !== null}
          onAttach={() => onAttach('aadhaar')}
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
          onChangeText={(pan) => onChange({ ...identity, pan: pan.toUpperCase().slice(0, 10) })}
        />
        <DocumentRow
          added={panOnFile || identity.panDocument !== null}
          onAttach={() => onAttach('pan')}
        />
      </View>
      <PhotoCard
        icon="id"
        title={licenceTitle}
        hint={licenceHint}
        added={licenceOnFile || identity.drivingLicenceDocument !== null}
        onAttach={() => onAttach('drivingLicence')}
      />
      <PhotoCard
        icon="scooter"
        title={rcTitle}
        hint={rcHint}
        added={rcOnFile || identity.rcDocument !== null}
        onAttach={() => onAttach('rc')}
      />
      <PhotoCard
        icon="shield"
        title={insuranceTitle}
        hint={insuranceHint}
        added={insuranceOnFile || identity.insuranceDocument !== null}
        onAttach={() => onAttach('insurance')}
      />
      <View style={styles.note}>
        <Icon name="shield" size={16} color={semantic.textMuted} />
        <Text variant="footnote" color={semantic.textMuted} style={styles.noteCopy}>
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
        </View>
        {photoCount > 0 ? (
          <Text variant="footnote" color={semantic.textSecondary}>
            {photosOnFileLabel}
          </Text>
        ) : null}
        {identity.photos.map((photo, index) => (
          <View key={`${photo.file.uri}-${index}`} style={styles.photoRow}>
            <Text variant="footnote" color={semantic.textSecondary} style={styles.needCopy}>
              {photoPlaceLabel(index, identity.photos.length)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={removePhotoLabel(index)}
              onPress={() =>
                onChange({
                  ...identity,
                  photos: identity.photos.filter((_, item) => item !== index),
                })
              }
            >
              <Icon name="x" size={18} color={semantic.danger} />
            </Pressable>
          </View>
        ))}
        <Button
          label={identity.photos.length >= photoMin ? selfieAddedLabel : addSelfieLabel}
          tone="mint"
          disabled={photoTotal >= photoMax}
          onPress={onPhoto}
          style={{ alignSelf: 'stretch' }}
        />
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
        </View>
        <Button
          label={identity.policeConsent ? agreedLabel : agreeLabel}
          tone={identity.policeConsent ? 'forest' : 'mint'}
          onPress={() => onChange({ ...identity, policeConsent: !identity.policeConsent })}
          style={{ alignSelf: 'stretch' }}
        />
      </View>
      <View style={styles.note}>
        <Icon name="clock" size={16} color={semantic.textMuted} />
        <Text variant="footnote" color={semantic.textMuted} style={styles.noteCopy}>
          {policeWait}
        </Text>
      </View>
      <View style={styles.note}>
        <Icon name="heart" size={16} color={semantic.textMuted} />
        <Text variant="footnote" color={semantic.textMuted} style={styles.noteCopy}>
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
