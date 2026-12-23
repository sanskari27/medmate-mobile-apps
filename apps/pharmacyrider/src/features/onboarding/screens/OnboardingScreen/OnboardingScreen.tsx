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
import { subscribeProfileReload } from '../../../../services/push/target';
import { nationalDigits } from '../../../auth/utils/phone';
import { useRiderPush } from '../../../dashboard/push/useRiderPush';
import { DobField } from '../../components/DobField/DobField';
import { createProfileApi, type ProfileApi } from '../../api/profile.api';
import { createWorkRatesApi, type WorkRatesApi } from '../../api/work-rates.api';
import type { RiderProfile } from '../../types/profile';
import { emptyWorkRates, type WorkRates } from '../../types/work';
import {
  aboutFieldErrors,
  aboutFrom,
  aboutIssue,
  bankFieldErrors,
  bankFrom,
  bankIssue,
  chosenWork,
  identityFieldErrors,
  identityFrom,
  identityIssue,
  mergeAbout,
  mergeBank,
  mergeIdentity,
  mergeWork,
  keptOnFile,
  photoMax,
  photoMin,
  profileGap,
  resumeStep,
  withDocument,
  workIssue,
  type AboutDraft,
  type AboutField,
  type BankDraft,
  type BankField,
  type DocumentSlot,
  type IdentityDraft,
  type IdentityField,
  type StepIndex,
} from '../../utils/draft';
import { stepPayload } from '../../utils/payload';
import { dailyBonusValue, perKmNote, perOrderValue } from '../../utils/rates';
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
  dailyBonusLabel,
  employeeSummary,
  employeeTitle,
  identityTitle,
  joinBody,
  joinTitle,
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
  panHint,
  panLabel,
  panTitle,
  partnerBadge,
  partnerSummary,
  partnerTitle,
  payoutAnytime,
  payoutAnytimeNote,
  payoutBoxTitle,
  payoutFallback,
  perOrderLabel,
  ratesFootnote,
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
  accountId?: string;
  api: ProfileApi;
  ratesApi: WorkRatesApi;
  today?: Date;
};

export function OnboardingScreen() {
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? '');
  const accountId = useAppSelector((state) => state.auth.session?.account.id ?? '');
  const api = useMemo(() => createProfileApi(configuredApiBaseUrl()), []);
  const ratesApi = useMemo(() => createWorkRatesApi(configuredApiBaseUrl()), []);
  return <OnboardingFlow token={token} accountId={accountId} api={api} ratesApi={ratesApi} />;
}

export function OnboardingFlow({
  token,
  accountId = '',
  api,
  ratesApi,
  today,
}: OnboardingFlowProps) {
  const insets = useSafeAreaInsets();
  const clock = useMemo(() => today ?? new Date(), [today]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [rates, setRates] = useState<WorkRates>(emptyWorkRates);
  const [workId, setWorkId] = useState('DELIVERY_PARTNER');
  const [about, setAbout] = useState(blankAbout);
  const [identity, setIdentity] = useState(blankIdentity);
  const [bank, setBank] = useState(blankBank);
  const [step, setStep] = useState<StepIndex>(0);
  const [editing, setEditing] = useState(false);
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [documentSlot, setDocumentSlot] = useState<DocumentSlot | null>(null);
  useRiderPush(token);
  useEffect(() => subscribeProfileReload(() => setReloadKey((value) => value + 1)), []);

  useEffect(() => {
    let live = true;
    setPhase('loading');
    void Promise.allSettled([api.read(token), ratesApi.read(token)]).then(
      ([profileResult, ratesResult]) => {
        if (!live) return;
        if (profileResult.status === 'rejected') {
          setPhase('error');
          return;
        }
        const next = profileResult.value;
        setProfile(next);
        setRates(ratesResult.status === 'fulfilled' ? ratesResult.value : emptyWorkRates);
        setWorkId(chosenWork(next.partnerType));
        setAbout(aboutFrom(next));
        setIdentity(identityFrom(next));
        setBank(bankFrom(next));
        setStep(resumeStep(next, clock));
        setEditing(false);
        setError(null);
        setShowErrors(false);
        setPhase('ready');
      },
    );
    return () => {
      live = false;
    };
  }, [api, ratesApi, token, reloadKey, clock]);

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
      ? workIssue(workId)
      : step === 1
        ? aboutIssue(about, clock)
        : step === 2
          ? identityIssue(identity, onFile)
          : bankIssue(bank);
  const aboutErrors = showErrors && step === 1 ? aboutFieldErrors(about, clock) : {};
  const identityErrors = showErrors && step === 2 ? identityFieldErrors(identity, onFile) : {};
  const bankErrors = showErrors && step === 3 ? bankFieldErrors(bank) : {};
  const title =
    step === 0 ? joinTitle : step === 1 ? aboutTitle : step === 2 ? identityTitle : bankTitle;
  const body = step === 0 ? joinBody : stepBody(step);
  const payout = workId === 'DELIVERY_PARTNER' ? payoutAnytime : '';
  const payoutNote = workId === 'DELIVERY_PARTNER' ? payoutAnytimeNote : null;
  const gap = profile ? profileGap(workId, about, identity, bank, onFile, clock) : null;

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
    const blocked = step === 3 ? profileGap(workId, about, identity, bank, onFile, clock) : null;
    if (issue || blocked) {
      setShowErrors(true);
      if (blocked) setStep(blocked.step);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const saved = await api.save(token, stepPayload(step, workId, about, identity, bank));
      const workAfter = mergeWork(workId, saved);
      const aboutAfter = mergeAbout(about, saved);
      const identityAfter = mergeIdentity(identity, saved);
      const bankAfter = mergeBank(bank, saved);
      const filesAfter = keptOnFile(onFile, saved);
      const remaining = profileGap(
        workAfter,
        aboutAfter,
        identityAfter,
        bankAfter,
        filesAfter,
        clock,
      );
      setProfile(saved);
      setWorkId(workAfter);
      setAbout(aboutAfter);
      setIdentity(identityAfter);
      setBank(bankAfter);
      const accepted =
        step === 3 &&
        remaining === null &&
        (saved.verificationStatus === 'pending' || saved.verificationStatus === 'approved');
      if (accepted) {
        setEditing(false);
        setShowErrors(false);
      } else if (step < 3) {
        setShowErrors(false);
        setStep((step + 1) as StepIndex);
      } else if (remaining) {
        setShowErrors(true);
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
    return (
      <DashboardScreen
        name={profile.name}
        online={profile.online}
        token={token}
        accountId={accountId}
        emergencyPhone={profile.emergencyPhone}
      />
    );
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
          onPress={() => {
            setShowErrors(false);
            setStep((step - 1) as StepIndex);
          }}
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
              {body}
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
            <WorkStep rates={rates} selectedId={workId} onSelect={setWorkId} />
          ) : step === 1 ? (
            <AboutStep about={about} today={clock} errors={aboutErrors} onChange={setAbout} />
          ) : step === 2 ? (
            <IdentityStep
              identity={identity}
              errors={identityErrors}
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
            <BankStep
              bank={bank}
              errors={bankErrors}
              payout={payout}
              payoutNote={payoutNote}
              onChange={setBank}
            />
          )}
          <Text variant="footnote" color={semantic.textSecondary}>
            {nextHint(step)}
          </Text>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {error ? (
          <Text variant="footnote" color={semantic.danger}>
            {error}
          </Text>
        ) : null}
        <Button
          label={actionLabel(step, gap === null)}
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

function WorkStep({
  rates,
  selectedId,
  onSelect,
}: {
  rates: WorkRates;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.offerList}>
      <WorkOptionCard
        title={partnerTitle}
        badge={partnerBadge}
        summary={partnerSummary}
        icon="bolt"
        selected={selectedId === 'DELIVERY_PARTNER'}
        onSelect={() => onSelect('DELIVERY_PARTNER')}
        lines={[
          {
            label: perOrderLabel,
            value: perOrderValue(rates.perOrderRupees),
            note: perKmNote(rates.perKmRupees),
          },
          {
            label: dailyBonusLabel,
            value: dailyBonusValue(rates.dailyBonusRupees),
            note: null,
          },
          { label: payoutBoxTitle, value: payoutAnytime, note: payoutAnytimeNote },
        ]}
      />
      <WorkOptionCard
        title={employeeTitle}
        badge={null}
        summary={employeeSummary}
        icon="briefcase"
        selected={selectedId === 'MEDMATE_EMPLOYEE'}
        onSelect={() => onSelect('MEDMATE_EMPLOYEE')}
        lines={[]}
      />
      <Text variant="footnote" color={semantic.textMuted}>
        {ratesFootnote}
      </Text>
    </View>
  );
}

function WorkOptionCard({
  title,
  badge,
  summary,
  icon,
  selected,
  lines,
  onSelect,
}: {
  title: string;
  badge: string | null;
  summary: string;
  icon: 'bolt' | 'briefcase';
  selected: boolean;
  lines: { label: string; value: string; note: string | null }[];
  onSelect: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      onPress={onSelect}
      style={[styles.offer, selected ? styles.offerOn : null]}
    >
      <View style={styles.offerTop}>
        <View style={styles.iconTile}>
          <Icon name={icon} size={18} color={brand.green} />
        </View>
        <View style={styles.cardCopy}>
          <View style={styles.offerTitle}>
            <Text variant="headline">{title}</Text>
            {badge ? (
              <View style={styles.badge}>
                <Text variant="caption2" color={gold.ink}>
                  {badge}
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="footnote" color={semantic.textMuted}>
            {summary}
          </Text>
        </View>
        <View style={[styles.radio, selected ? styles.radioOn : null]}>
          {selected ? <View style={styles.radioDot} /> : null}
        </View>
      </View>
      {lines.length > 0 ? (
        <View style={styles.rates}>
          {lines.map((line) => (
            <RateRow key={line.label} line={line} />
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

function RateRow({ line }: { line: { label: string; value: string; note: string | null } }) {
  return (
    <View style={styles.rateRow}>
      <View style={styles.needCopy}>
        <Text variant="subheadline">{line.label}</Text>
        {line.note ? (
          <Text variant="caption1" color={semantic.textMuted}>
            {line.note}
          </Text>
        ) : null}
      </View>
      <Text variant="subheadlineEmphasized" style={styles.rateValue}>
        {line.value}
      </Text>
    </View>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text variant="caption" color={semantic.danger}>
      {message}
    </Text>
  );
}

function AboutStep({
  about,
  today,
  errors,
  onChange,
}: {
  about: AboutDraft;
  today: Date;
  errors: Partial<Record<AboutField, string>>;
  onChange: (next: AboutDraft) => void;
}) {
  return (
    <>
      <TextField
        label={nameLabel}
        value={about.name}
        error={errors.name}
        onChangeText={(name) => onChange({ ...about, name })}
      />
      <View style={styles.field}>
        <TextField
          label={emailLabel}
          value={about.email}
          placeholder={emailPlaceholder}
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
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
          error={errors.dob}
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
        <View style={[styles.phoneBox, errors.emergency ? styles.phoneBoxError : null]}>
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
        <FieldError message={errors.emergency} />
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
          error={errors.referral}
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
  error,
  onAttach,
}: {
  icon: 'id' | 'scooter' | 'shield';
  title: string;
  hint: string;
  added: boolean;
  error?: string;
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
      <DocumentRow added={added} error={error} onAttach={onAttach} />
    </View>
  );
}

function DocumentRow({
  added,
  error,
  onAttach,
}: {
  added: boolean;
  error?: string;
  onAttach: () => void;
}) {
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
      <FieldError message={error} />
    </View>
  );
}

function IdentityStep({
  identity,
  errors,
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
  errors: Partial<Record<IdentityField, string>>;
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
          error={errors.aadhaar}
          onChangeText={(aadhaar) =>
            onChange({ ...identity, aadhaar: aadhaar.replace(/\D/g, '').slice(0, 12) })
          }
        />
        <DocumentRow
          added={aadhaarOnFile || identity.aadhaarDocument !== null}
          error={errors.aadhaarDocument}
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
          error={errors.pan}
          onChangeText={(pan) => onChange({ ...identity, pan: pan.toUpperCase().slice(0, 10) })}
        />
        <DocumentRow
          added={panOnFile || identity.panDocument !== null}
          error={errors.panDocument}
          onAttach={() => onAttach('pan')}
        />
      </View>
      <PhotoCard
        icon="id"
        title={licenceTitle}
        hint={licenceHint}
        added={licenceOnFile || identity.drivingLicenceDocument !== null}
        error={errors.drivingLicence}
        onAttach={() => onAttach('drivingLicence')}
      />
      <PhotoCard
        icon="scooter"
        title={rcTitle}
        hint={rcHint}
        added={rcOnFile || identity.rcDocument !== null}
        error={errors.rc}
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
        <FieldError message={errors.photos} />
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
        <FieldError message={errors.policeConsent} />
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

function BankStep({
  bank,
  errors,
  payout,
  payoutNote,
  onChange,
}: {
  bank: BankDraft;
  errors: Partial<Record<BankField, string>>;
  payout: string;
  payoutNote: string | null;
  onChange: (next: BankDraft) => void;
}) {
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
              error={errors.accountHolder}
              onChangeText={(accountHolder) => onChange({ ...bank, accountHolder })}
            />
            <TextField
              label={accountLabel}
              value={bank.accountNumber}
              keyboardType="number-pad"
              error={errors.accountNumber}
              onChangeText={(accountNumber) =>
                onChange({ ...bank, accountNumber: accountNumber.replace(/\D/g, '').slice(0, 18) })
              }
            />
            <TextField
              label={ifscLabel}
              value={bank.ifsc}
              autoCapitalize="characters"
              error={errors.ifsc}
              onChangeText={(ifsc) => onChange({ ...bank, ifsc: ifsc.toUpperCase().slice(0, 11) })}
            />
          </>
        ) : (
          <TextField
            label={upiLabel}
            value={bank.upiId}
            placeholder={upiPlaceholder}
            autoCapitalize="none"
            error={errors.upiId}
            onChangeText={(upiId) => onChange({ ...bank, upiId })}
          />
        )}
        <Checkbox
          label={acceptLabel}
          checked={bank.accepted}
          onChange={(accepted) => onChange({ ...bank, accepted })}
        />
        <FieldError message={errors.accepted} />
      </View>
      <View style={styles.monday}>
        <Text variant="headline" color={gold.ink}>
          {payoutBoxTitle}
        </Text>
        <Text variant="footnote" color={gold.ink}>
          {payout || payoutFallback}
        </Text>
        {payoutNote ? (
          <Text variant="footnote" color={gold.ink}>
            {payoutNote}
          </Text>
        ) : null}
      </View>
    </>
  );
}
