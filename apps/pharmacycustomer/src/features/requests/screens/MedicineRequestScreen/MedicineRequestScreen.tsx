import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Icon,
  QuantityStepper,
  Spinner,
  Text,
  type IconName,
} from '@medmate/base-components';
import { brand, elevation, gold, hairline, mint, radii, semantic, spacing } from '@medmate/theme';

import { selectSelectedAddress } from '../../../../store/selectors/address.selectors';
import { addressLabel } from '../../../address/utils/copy';
import { configuredApiBaseUrl } from '../../../../config/env';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppSelector } from '../../../../hooks/use-store';
import { ApiError } from '../../../../services/api/problem';
import { formatSignedInPhone, storedNationalDigits } from '../../../../utils/phone';
import { backLabel, sentWhen, statusLabel } from '../../../prescriptions/utils/copy';
import { createPrescriptionApi } from '../../../prescriptions/api/prescription.api';
import type { UploadStatus, UploadSummary } from '../../../prescriptions/types/prescription';
import { createRequestApi } from '../../api/request.api';
import type { RequestPrescription, RequestTiming } from '../../types/request';
import {
  asSoon,
  asSoonHint,
  attachEmpty,
  attachFailed,
  attachHint,
  attachLabel,
  attachMethodTitle,
  attachPrompt,
  attachPromptBody,
  attachLoading,
  attachNone,
  attachSignedOut,
  changeAddress,
  changeLabel,
  changePhone,
  chooseAddress,
  deliverToLabel,
  medicineDetails,
  medicineDetailsPlaceholder,
  medicineName,
  medicinePlaceholder,
  medicineSection,
  noteLabel,
  notePlaceholder,
  phoneLabel,
  phonePlaceholder,
  pickSent,
  prescriptionNo,
  prescriptionSection,
  prescriptionUnsure,
  prescriptionYes,
  quantityLabel,
  requestAssurance,
  requestExample,
  requestExampleLead,
  requestHeadline,
  requestSubtitle,
  requestTitle,
  scheduleHint,
  scheduleLater,
  sendRequest,
  teamCalls,
  tryAgain,
  timingSection,
  uploadLater,
  uploadOwn,
  uploadOwnBody,
} from '../../utils/copy';
import { requestBody, requestFieldErrors, type RequestField } from '../../utils/form';
import { KeyboardLift } from '../../../../shared/components/KeyboardLift/KeyboardLift';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;
type RequestRoute = RouteProp<DashboardStackParamList, 'MedicineRequest'>;

const choices = [
  { value: 'required', label: prescriptionYes },
  { value: 'not_required', label: prescriptionNo },
  { value: 'unsure', label: prescriptionUnsure },
];

const statusTone: Record<UploadStatus, { fill: string; ink: string }> = {
  pending: { fill: gold[50], ink: gold.ink },
  approved: { fill: mint[50], ink: brand.green },
  rejected: { fill: semantic.dangerMuted, ink: semantic.danger },
};

const dismissDialog = 'Dismiss dialog';
const pickerBack = 'Back to choices';

type PickerStep = 'method' | 'list';

export function MedicineRequestScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RequestRoute>();
  const insets = useSafeAreaInsets();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const phone = useAppSelector((state) => state.auth.session?.account.phone ?? '');
  const address = useAppSelector(selectSelectedAddress);
  const requests = useMemo(() => createRequestApi(configuredApiBaseUrl()), []);
  const prescriptions = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [name, setName] = useState('');
  const [details, setDetails] = useState('');
  const [qty, setQty] = useState(1);
  const [prescription, setPrescription] = useState<RequestPrescription>('unsure');
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [uploads, setUploads] = useState<UploadSummary[]>([]);
  const [uploadsPhase, setUploadsPhase] = useState<'loading' | 'ready' | 'failed' | 'signedOut'>(
    'loading',
  );
  const [uploadsError, setUploadsError] = useState<string | null>(null);
  const [uploadAttempt, setUploadAttempt] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState<PickerStep>('method');
  const [timing, setTiming] = useState<RequestTiming>('asap');
  const [neededAt, setNeededAt] = useState<Date | null>(null);
  const [contact, setContact] = useState(storedNationalDigits(phone));
  const [editingPhone, setEditingPhone] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const returned = route.params?.prescriptionUploadId;
    if (returned) setUploadId(returned);
  }, [route.params?.prescriptionUploadId]);

  const loadUploads = useCallback(() => {
    if (token === null) {
      setUploadsPhase('signedOut');
      return;
    }
    void uploadAttempt; // retry changes this so the focused screen loads again
    let active = true;
    setUploadsPhase('loading');
    void prescriptions.list(token).then(
      (rows) => {
        if (!active) return;
        setUploads(rows);
        setUploadsPhase('ready');
      },
      (caught: unknown) => {
        if (!active) return;
        setUploadsPhase('failed');
        setUploadsError(caught instanceof ApiError ? caught.detail : attachFailed);
      },
    );
    return () => {
      active = false;
    };
  }, [prescriptions, token, uploadAttempt]);

  useFocusEffect(loadUploads);

  async function send() {
    if (token === null) {
      setError('Sign in to continue');
      return;
    }
    const draft = {
      name,
      details,
      qty,
      prescription,
      prescriptionUploadId: uploadId,
      timing,
      neededAt: neededAt ? neededAt.toISOString() : null,
      addressId: address?.id ?? '',
      phone: contact,
      note,
    };
    setShowErrors(true);
    const problems = requestFieldErrors(draft, new Date());
    if (problems.phone) setEditingPhone(true);
    if (Object.keys(problems).length > 0) return;
    setSending(true);
    setError(null);
    try {
      await requests.create(token, requestBody(draft));
      navigation.replace('MedicineRequests');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : 'Request could not be sent');
    } finally {
      setSending(false);
    }
  }

  const delivery = address
    ? `${addressLabel(address.label)} · ${address.line1}, ${address.line2}`
    : chooseAddress;
  const selectedUpload = uploads.find((upload) => upload.id === uploadId) ?? null;
  const fieldErrors: Partial<Record<RequestField, string>> = showErrors
    ? requestFieldErrors(
        {
          name,
          details,
          qty,
          prescription,
          prescriptionUploadId: uploadId,
          timing,
          neededAt: neededAt ? neededAt.toISOString() : null,
          addressId: address?.id ?? '',
          phone: contact,
          note,
        },
        new Date(),
      )
    : {};

  function openPicker() {
    setPickerStep('method');
    setPickerOpen(true);
  }

  function closePicker() {
    setPickerOpen(false);
    setPickerStep('method');
  }

  return (
    <KeyboardLift style={styles.root}>
      <StatusBar style="light" />
      <RequestBar onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text variant="title2">{requestHeadline}</Text>
          <Text variant="footnote" color={semantic.textSecondary}>
            {requestSubtitle}
          </Text>
        </View>
        <View style={styles.example}>
          <View style={styles.exampleMark}>
            <Icon name="info" size={16} color={semantic.textOnBrand} />
          </View>
          <Text variant="footnote" color={semantic.textSecondary} style={styles.flex}>
            <Text variant="footnoteEmphasized">{requestExampleLead}</Text>
            {requestExample}
          </Text>
        </View>
        <View style={styles.block}>
          <Text variant="headline">{medicineSection}</Text>
          <Field
            label={medicineName}
            value={name}
            placeholder={medicinePlaceholder}
            multiline={false}
            error={fieldErrors.name}
            onChange={setName}
          />
          <Field
            label={medicineDetails}
            value={details}
            placeholder={medicineDetailsPlaceholder}
            multiline={false}
            error={fieldErrors.details}
            onChange={setDetails}
          />
          <View style={styles.qtyRow}>
            <Text variant="subheadline">{quantityLabel}</Text>
            <QuantityStepper value={qty} onChange={setQty} min={1} max={99} />
          </View>
        </View>
        <View style={styles.block}>
          <Text variant="headline">{prescriptionSection}</Text>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={prescriptionSection}
            style={styles.stack}
          >
            {choices.map((choice) => (
              <PrescriptionOption
                key={choice.value}
                label={choice.label}
                selected={prescription === choice.value}
                onPress={() => {
                  const next = choice.value as RequestPrescription;
                  setPrescription(next);
                  if (next === 'not_required') {
                    setUploadId(null);
                    closePicker();
                  }
                }}
              />
            ))}
          </View>
          {prescription === 'not_required' ? null : (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={selectedUpload ? selectedUpload.fileName : attachPrompt}
                accessibilityState={{ selected: selectedUpload !== null }}
                onPress={openPicker}
                style={[styles.choice, selectedUpload ? styles.choiceOn : null]}
              >
                <View style={styles.choiceIcon}>
                  <Icon name="rx-up" size={22} color={brand.forest} />
                </View>
                <View style={styles.flex}>
                  <Text variant="callout" numberOfLines={1}>
                    {selectedUpload ? selectedUpload.fileName : attachPrompt}
                  </Text>
                  <Text variant="footnote" color={semantic.textMuted} numberOfLines={2}>
                    {selectedUpload ? sentWhen(selectedUpload.createdAt) : attachPromptBody}
                  </Text>
                </View>
                <Icon name="chev-r" size={16} color={semantic.textMuted} />
              </Pressable>
              {uploadsPhase === 'signedOut' && !pickerOpen ? (
                <Text variant="footnote" color={semantic.textSecondary}>
                  {attachSignedOut}
                </Text>
              ) : null}
              <Text variant="caption" color={semantic.textMuted}>
                {uploadLater}
              </Text>
              <PrescriptionDialog
                open={pickerOpen}
                step={pickerStep}
                phase={uploadsPhase}
                error={uploadsError}
                uploads={uploads}
                uploadId={uploadId}
                onClose={closePicker}
                onStep={setPickerStep}
                onUpload={() => {
                  closePicker();
                  navigation.navigate('UploadPrescription', { purpose: 'request' });
                }}
                onSelect={(id) => {
                  setUploadId(id);
                  closePicker();
                }}
                onRetry={() => setUploadAttempt((current) => current + 1)}
              />
            </>
          )}
        </View>
        <View style={styles.block}>
          <Text variant="headline">{timingSection}</Text>
          <TimingOption
            label={asSoon}
            hint={asSoonHint}
            icon="bolt"
            selected={timing === 'asap'}
            onPress={() => setTiming('asap')}
          />
          <TimingOption
            label={scheduleLater}
            hint={scheduleHint}
            icon="clock"
            selected={timing === 'scheduled'}
            onPress={() => {
              setTiming('scheduled');
              setNeededAt((current) => current ?? new Date(Date.now() + 60 * 60 * 1000));
            }}
          />
          {timing === 'scheduled' && neededAt ? (
            <DateTimePicker
              value={neededAt}
              mode="datetime"
              onChange={(_event, date) => {
                if (date) setNeededAt(date);
              }}
            />
          ) : null}
          {fieldErrors.neededAt ? (
            <Text variant="footnote" color={semantic.danger}>
              {fieldErrors.neededAt}
            </Text>
          ) : null}
        </View>
        <View style={styles.block}>
          <View style={styles.sectionHead}>
            <Text variant="headline">{deliverToLabel}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={changeAddress}
              onPress={() => navigation.navigate('AddressPicker')}
            >
              <Text variant="linkLabel" color={brand.green}>
                {changeLabel}
              </Text>
            </Pressable>
          </View>
          <View style={styles.card}>
            <View style={styles.line}>
              <Icon name="home" size={18} color={brand.green} />
              <Text variant="footnote" style={styles.flex}>
                {delivery}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.line}>
              <Icon name="phone" size={18} color={brand.green} />
              <Text variant="footnote" style={styles.flex}>
                {contact.length > 0 ? teamCalls(formatSignedInPhone(contact)) : phoneLabel}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={changePhone}
                onPress={() => setEditingPhone(true)}
              >
                <Text variant="linkLabel" color={brand.green}>
                  {changeLabel}
                </Text>
              </Pressable>
            </View>
            {editingPhone ? (
              <Field
                label={phoneLabel}
                value={contact}
                placeholder={phonePlaceholder}
                multiline={false}
                error={fieldErrors.phone}
                onChange={setContact}
              />
            ) : null}
          </View>
          {fieldErrors.addressId ? (
            <Text variant="footnote" color={semantic.danger}>
              {fieldErrors.addressId}
            </Text>
          ) : null}
        </View>
        <Field
          label={noteLabel}
          value={note}
          placeholder={notePlaceholder}
          multiline
          error={fieldErrors.note}
          onChange={setNote}
        />
        <View style={styles.assurance}>
          <View style={styles.assuranceMark}>
            <Icon name="phone" size={16} color={brand.green} />
          </View>
          <Text variant="caption" color={semantic.textSecondary} style={styles.flex}>
            {requestAssurance}
          </Text>
        </View>
        {error ? (
          <Text variant="footnote" color={semantic.danger}>
            {error}
          </Text>
        ) : null}
      </ScrollView>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <Button
          label={sendRequest}
          tone="filled"
          size="large"
          disabled={sending}
          style={styles.full}
          onPress={() => void send()}
        />
      </View>
    </KeyboardLift>
  );
}

function PrescriptionOption({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.timing, selected ? styles.timingOn : styles.timingOff]}
    >
      <RadioMark selected={selected} />
      <Text variant="subheadline" style={styles.flex}>
        {label}
      </Text>
    </Pressable>
  );
}

function PrescriptionDialog({
  open,
  step,
  phase,
  error,
  uploads,
  uploadId,
  onClose,
  onStep,
  onUpload,
  onSelect,
  onRetry,
}: {
  open: boolean;
  step: PickerStep;
  phase: 'loading' | 'ready' | 'failed' | 'signedOut';
  error: string | null;
  uploads: UploadSummary[];
  uploadId: string | null;
  onClose: () => void;
  onStep: (step: PickerStep) => void;
  onUpload: () => void;
  onSelect: (id: string | null) => void;
  onRetry: () => void;
}) {
  const insets = useSafeAreaInsets();
  const listing = step === 'list';
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={dialog.scrim} accessibilityViewIsModal>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dismissDialog}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={[dialog.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <View style={dialog.handle} />
          <View style={dialog.heading}>
            {listing ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={pickerBack}
                onPress={() => onStep('method')}
                style={dialog.iconButton}
              >
                <Icon name="chev-l" size={20} color={brand.forest} />
              </Pressable>
            ) : null}
            <View style={styles.flex}>
              <Text variant="title3">{listing ? attachLabel : attachMethodTitle}</Text>
              <Text variant="footnote" color={semantic.textMuted}>
                {listing ? attachHint : attachPromptBody}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={dialog.iconButton}
            >
              <Icon name="x" size={18} color={semantic.textSecondary} />
            </Pressable>
          </View>
          {listing ? (
            <View style={dialog.listWrap}>
              {phase === 'loading' ? (
                <View style={dialog.status}>
                  <Spinner label={attachLoading} />
                </View>
              ) : null}
              {phase === 'failed' ? (
                <View style={dialog.status}>
                  <Text variant="footnote" color={semantic.danger} style={dialog.center}>
                    {error}
                  </Text>
                  <Button label={tryAgain} tone="outline" onPress={onRetry} />
                </View>
              ) : null}
              {phase === 'signedOut' ? (
                <Text variant="footnote" color={semantic.textSecondary} style={dialog.center}>
                  {attachSignedOut}
                </Text>
              ) : null}
              {phase === 'ready' && uploads.length === 0 ? (
                <View style={dialog.status}>
                  <View style={styles.choiceIcon}>
                    <Icon name="rx-doc" size={22} color={semantic.textMuted} />
                  </View>
                  <Text variant="footnote" color={semantic.textMuted} style={dialog.center}>
                    {attachEmpty}
                  </Text>
                </View>
              ) : null}
              {phase === 'ready' && uploads.length > 0 ? (
                <ScrollView
                  style={dialog.list}
                  contentContainerStyle={dialog.listContent}
                  showsVerticalScrollIndicator={false}
                >
                  {uploads.map((upload) => (
                    <UploadChoice
                      key={upload.id}
                      upload={upload}
                      selected={uploadId === upload.id}
                      onPress={() => onSelect(upload.id)}
                    />
                  ))}
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityLabel={attachNone}
                    accessibilityState={{ selected: uploadId === null }}
                    onPress={() => onSelect(null)}
                    style={[dialog.row, uploadId === null ? dialog.rowOn : null]}
                  >
                    <View style={styles.choiceIcon}>
                      <Icon name="minus" size={18} color={semantic.textMuted} />
                    </View>
                    <Text variant="callout" style={styles.flex}>
                      {attachNone}
                    </Text>
                    {uploadId === null ? <Icon name="check" size={18} color={brand.green} /> : null}
                  </Pressable>
                </ScrollView>
              ) : null}
            </View>
          ) : (
            <View style={dialog.options}>
              <MethodChoice
                label={uploadOwn}
                body={uploadOwnBody}
                icon="rx-up"
                onPress={onUpload}
              />
              <MethodChoice
                label={pickSent}
                body={attachHint}
                icon="rx-doc"
                onPress={() => onStep('list')}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

function MethodChoice({
  label,
  body,
  icon,
  onPress,
}: {
  label: string;
  body: string;
  icon: IconName;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={dialog.row}
    >
      <View style={styles.choiceIcon}>
        <Icon name={icon} size={22} color={brand.forest} />
      </View>
      <View style={styles.choiceCopy}>
        <Text variant="callout">{label}</Text>
        <Text variant="footnote" color={semantic.textMuted}>
          {body}
        </Text>
      </View>
      <Icon name="chev-r" size={16} color={semantic.textMuted} />
    </Pressable>
  );
}

function RequestBar({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        onPress={onBack}
        style={styles.side}
      >
        <Icon name="arrow-left" size={22} color={semantic.textOnBrand} />
      </Pressable>
      <Text variant="storeNavTitle" color={semantic.textOnBrand} style={styles.headerTitle}>
        {requestTitle}
      </Text>
      <View style={styles.side} />
    </View>
  );
}

function UploadChoice({
  upload,
  selected,
  onPress,
}: {
  upload: UploadSummary;
  selected: boolean;
  onPress: () => void;
}) {
  const tone = statusTone[upload.status];
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={upload.fileName}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[dialog.row, selected ? dialog.rowOn : null]}
    >
      <View style={styles.choiceIcon}>
        <Icon name="rx-doc" size={20} color={brand.forest} />
      </View>
      <View style={styles.choiceCopy}>
        <Text variant="callout" numberOfLines={1}>
          {upload.fileName}
        </Text>
        <Text variant="footnote" color={semantic.textMuted}>
          {sentWhen(upload.createdAt)}
        </Text>
      </View>
      <View style={[styles.pill, { backgroundColor: tone.fill }]}>
        <Text variant="captionStrong" color={tone.ink}>
          {statusLabel(upload.status)}
        </Text>
      </View>
      {selected ? <Icon name="check" size={18} color={brand.green} /> : null}
    </Pressable>
  );
}

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.radio, selected ? styles.radioOn : styles.radioOff]}>
      {selected ? <View style={styles.radioDot} /> : null}
    </View>
  );
}

function TimingOption({
  label,
  hint,
  icon,
  selected,
  onPress,
}: {
  label: string;
  hint: string;
  icon: IconName;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.timing, selected ? styles.timingOn : styles.timingOff]}
    >
      <View style={styles.timingIcon}>
        <Icon name={icon} size={18} color={brand.green} />
      </View>
      <View style={styles.flex}>
        <Text variant="subheadlineEmphasized">{label}</Text>
        <Text variant="caption" color={semantic.textMuted}>
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  multiline: boolean;
  error?: string;
}) {
  return (
    <View style={styles.field}>
      <Text variant="caption" color={semantic.textSecondary}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={semantic.textFaint}
        onChangeText={onChange}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[styles.input, multiline ? styles.note : null, error ? styles.inputError : null]}
      />
      {error ? (
        <Text variant="footnote" color={semantic.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: semantic.page },
  header: {
    backgroundColor: brand.forest,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  side: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { padding: spacing.lg, gap: spacing.xxl },
  intro: { gap: spacing.sm },
  example: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
    backgroundColor: semantic.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    ...elevation.low,
  },
  exampleMark: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    borderRadius: radii.circle,
    backgroundColor: brand.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: { gap: spacing.md },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stack: { gap: spacing.sm },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.xl,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: brand.green,
    backgroundColor: semantic.surface,
  },
  choiceOn: { borderColor: brand.forest, backgroundColor: mint[50] },
  choiceIcon: {
    width: spacing.giant,
    height: spacing.giant,
    borderRadius: radii.xl,
    backgroundColor: mint[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceCopy: { flex: 1, gap: spacing.xxs },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  radio: {
    width: spacing.xxl,
    height: spacing.xxl,
    borderRadius: radii.circle,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: brand.green, backgroundColor: semantic.surface },
  radioOff: { borderColor: semantic.borderStrong, backgroundColor: semantic.surface },
  radioDot: {
    width: spacing.md,
    height: spacing.md,
    borderRadius: radii.circle,
    backgroundColor: brand.green,
  },
  full: { alignSelf: 'stretch' },
  timing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.xl,
    borderWidth: hairline,
    padding: spacing.lg,
  },
  timingOn: { borderColor: brand.green, backgroundColor: semantic.tint },
  timingOff: { borderColor: semantic.border, backgroundColor: semantic.surface },
  timingIcon: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    borderRadius: radii.circle,
    backgroundColor: semantic.tintStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: {
    backgroundColor: semantic.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...elevation.low,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  divider: { height: hairline, backgroundColor: semantic.border },
  assurance: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
    backgroundColor: semantic.tint,
    borderRadius: radii.xl,
    padding: spacing.lg,
  },
  assuranceMark: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    borderRadius: radii.circle,
    backgroundColor: semantic.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: spacing.xs },
  input: {
    backgroundColor: semantic.surface,
    borderColor: semantic.border,
    borderWidth: hairline,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: semantic.text,
    minHeight: 48,
  },
  inputError: { borderColor: semantic.danger },
  note: { minHeight: spacing.giant * 2, paddingTop: spacing.md },
  flex: { flex: 1 },
  bar: {
    padding: spacing.lg,
    backgroundColor: semantic.surface,
    borderTopWidth: hairline,
    borderTopColor: semantic.border,
  },
});

const dialog = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: semantic.scrim },
  sheet: {
    backgroundColor: semantic.page,
    borderTopLeftRadius: radii.huge,
    borderTopRightRadius: radii.huge,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.lg,
    maxHeight: '85%',
  },
  handle: {
    alignSelf: 'center',
    width: spacing.huge,
    height: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: semantic.borderStrong,
  },
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  iconButton: {
    width: spacing.giant,
    height: spacing.giant,
    borderRadius: radii.circle,
    backgroundColor: semantic.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  options: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: hairline,
    borderColor: semantic.border,
    backgroundColor: semantic.surface,
  },
  rowOn: { borderColor: brand.green, backgroundColor: mint[50] },
  listWrap: { gap: spacing.sm },
  list: { maxHeight: spacing.giant * 8 },
  listContent: { gap: spacing.sm },
  status: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  center: { textAlign: 'center' },
});
