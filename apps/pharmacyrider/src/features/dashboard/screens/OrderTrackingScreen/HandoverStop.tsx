import { Icon, Text, type IconName } from '@medmate/base-components';
import { brand, gold, semantic } from '@medmate/theme';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { errorDetail } from '../../../../services/api/problem';
import { subscribePaymentCollected } from '../../../../services/push/target';
import { riderPushRegistered } from '../../../../services/push/session';
import { SlideToConfirm } from '../../components/SlideToConfirm/SlideToConfirm';
import {
  handoverCheckOtp,
  handoverCheckPayment,
  handoverCheckPhoto,
  handoverCheckPhotoId,
  handoverCheckReceiver,
  orderTrackingCallCustomer,
  orderTrackingCameraDenied,
  orderTrackingChecksProgress,
  orderTrackingCustomer,
  orderTrackingCustomerNote,
  orderTrackingCustomerProblem,
  orderTrackingDelivered,
  orderTrackingHandover,
  orderTrackingHandoverPhoto,
  orderTrackingHandoverPhotoHint,
  orderTrackingIdAadhaar,
  orderTrackingIdDigits,
  orderTrackingIdLicence,
  orderTrackingIdMatch,
  orderTrackingIdPlaceholder,
  orderTrackingIdVoter,
  orderTrackingLandmark,
  orderTrackingNavigate,
  orderTrackingOtp,
  orderTrackingOtpHint,
  orderTrackingOtpMissing,
  orderTrackingOtpWrong,
  orderTrackingPaid,
  orderTrackingPaidChip,
  orderTrackingPaidHint,
  orderTrackingPayment,
  orderTrackingPaymentHint,
  orderTrackingPaymentQr,
  orderTrackingPaymentSuccess,
  orderTrackingPaymentSuccessHint,
  orderTrackingPhotoId,
  orderTrackingPhotoIdHint,
  orderTrackingReceiver,
  orderTrackingReceiverFamily,
  orderTrackingReceiverHint,
  orderTrackingReceiverName,
  orderTrackingReceiverNamePlaceholder,
  orderTrackingRx,
  orderTrackingTake,
} from '../../utils/copy';
import {
  deliveryOtpIncorrect,
  deliveryReceiver,
  digitsOnly,
  familyNameMax,
  givenName,
  handoverChecks,
  handoverDoneCount,
  handoverFocus,
  idReady,
  otpAccepted,
  otpRefusal,
  otpRejected,
  receiverNameValue,
  receiverReady,
  rupees,
  type DeliveryReceiver,
  type HandoverCheck,
  type PhotoIdKind,
  type ReceiverChoice,
} from './handover';
import { trackingStyles as styles } from './OrderTrackingScreen.styles';
import { takeParcelPhoto } from './parcel-photo';
import { trackingPressStyle } from './press';
import { startCollectionWatch, type DoorstepPayment } from './collection';
import { collectLabel, mapsDestinationUrl, pharmacyTel, type PharmacyTrip } from './trip';

const otpLength = 4;

export function HandoverStop({
  trip,
  busy,
  onOpen,
  onProblem,
  onNotice,
  onVerify,
  onDeliver,
  onCollect,
}: {
  trip: PharmacyTrip;
  busy?: boolean;
  onOpen: (url: string | null) => void;
  onProblem: () => void;
  onNotice: (message: string | null) => void;
  onVerify: (otp: string) => Promise<void>;
  onDeliver: (otp: string, handover: DeliveryReceiver) => Promise<void>;
  onCollect: () => Promise<DoorstepPayment>;
}) {
  const checks = handoverChecks(trip.requiresPrescription, trip.paymentMethod === 'COD');
  const [code, setCode] = useState('');
  const [accepted, setAccepted] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const pending = useRef('');
  const [receiver, setReceiver] = useState<ReceiverChoice | null>(null);
  const [familyName, setFamilyName] = useState('');
  const [idKind, setIdKind] = useState<PhotoIdKind>('aadhaar');
  const [idTail, setIdTail] = useState('');
  const [idMatch, setIdMatch] = useState(false);
  const [uri, setUri] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  const [opened, setOpened] = useState<HandoverCheck | null>(null);
  const progress = {
    otp: accepted === code && otpAccepted(code) && !refused,
    payment: paid,
    receiver: receiverReady(receiver, familyName),
    photoId: idReady(idTail, idMatch),
    photo: uri != null,
  };
  const focus = handoverFocus(checks, progress, opened);
  const done = handoverDoneCount(checks, progress);
  const next = handoverFocus(checks, progress, null);

  function openCheck(check: HandoverCheck): void {
    if (opened === check || check === next) {
      setOpened(null);
      return;
    }
    setOpened(check);
  }

  async function photograph(): Promise<void> {
    const shot = await takeParcelPhoto();
    if (shot.kind === 'denied') {
      onNotice(orderTrackingCameraDenied);
      return;
    }
    if (shot.kind === 'photo') {
      onNotice(null);
      setUri(shot.uri);
    }
  }

  function enterCode(value: string): void {
    const next = digitsOnly(value, otpLength);
    pending.current = next;
    setRefused(false);
    setCode(next);
    if (!otpAccepted(next) || next === accepted) return;
    void confirm(next);
  }

  async function confirm(next: string): Promise<void> {
    try {
      await onVerify(next);
      if (pending.current !== next) return;
      setAccepted(next);
      setRefused(false);
      onNotice(null);
    } catch (caught) {
      if (pending.current !== next) return;
      const detail = errorDetail(caught);
      setAccepted(null);
      if (otpRefusal(detail)) {
        setRefused(true);
        if (detail !== deliveryOtpIncorrect) onNotice(detail);
        else onNotice(null);
        return;
      }
      onNotice(detail);
    }
  }

  function finish(): void {
    void submit();
  }

  async function submit(): Promise<void> {
    try {
      await onDeliver(code, deliveryReceiver(receiver, familyName));
    } catch (caught) {
      const detail = errorDetail(caught);
      if (otpRefusal(detail)) {
        setRefused(true);
        setOpened('otp');
        if (detail !== deliveryOtpIncorrect) onNotice(detail);
        return;
      }
      onNotice(detail);
    }
  }

  return (
    <View style={styles.content}>
      <View style={styles.chips}>
        {trip.requiresPrescription ? (
          <View style={[styles.chip, { backgroundColor: semantic.dangerMuted }]}>
            <Icon name="pill" size={12} color={semantic.danger} />
            <Text style={[styles.chipLabel, { color: semantic.danger }]}>{orderTrackingRx}</Text>
          </View>
        ) : null}
        {progress.otp && trip.paymentMethod === 'COD' && !paid ? (
          <View style={[styles.chip, { backgroundColor: semantic.savingsFill }]}>
            <Icon name="cash" size={12} color={semantic.savings} />
            <Text style={[styles.chipLabel, { color: semantic.savings }]}>
              {collectLabel(trip.payable)}
            </Text>
          </View>
        ) : null}
        {progress.otp && trip.paymentMethod !== 'COD' ? (
          <View style={[styles.chip, { backgroundColor: brand.green }]}>
            <Icon name="check" size={12} color={semantic.textOnBrand} />
            <Text style={[styles.chipLabel, { color: semantic.textOnBrand }]}>
              {orderTrackingPaidChip}
            </Text>
          </View>
        ) : null}
      </View>
      {progress.otp && trip.paymentMethod === 'COD' && paid ? (
        <View style={styles.paid}>
          <View style={styles.paidMark}>
            <Icon name="check" size={20} color={semantic.textOnBrand} />
          </View>
          <View style={styles.paidCopy}>
            <Text color={brand.green700} style={styles.paidTitle}>
              {orderTrackingPaymentSuccess}
            </Text>
            <Text color={semantic.textSecondary} style={styles.subtitle}>
              {orderTrackingPaymentSuccessHint}
            </Text>
          </View>
        </View>
      ) : null}
      {progress.otp && trip.paymentMethod !== 'COD' ? (
        <View style={styles.paid}>
          <View style={styles.paidMark}>
            <Icon name="check" size={20} color={semantic.textOnBrand} />
          </View>
          <View style={styles.paidCopy}>
            <Text color={brand.green700} style={styles.paidTitle}>
              {orderTrackingPaid(rupees(trip.payable))}
            </Text>
            <Text color={semantic.textSecondary} style={styles.subtitle}>
              {orderTrackingPaidHint}
            </Text>
          </View>
        </View>
      ) : null}
      <CustomerCard trip={trip} onOpen={onOpen} />
      <View style={styles.card}>
        <View style={styles.checksHead}>
          <View style={styles.checksTitleRow}>
            <Text style={styles.storeName}>{orderTrackingHandover}</Text>
            <Text color={semantic.textMuted} style={styles.checksCount}>
              {orderTrackingChecksProgress(done, checks.length)}
            </Text>
          </View>
          <View style={styles.progress}>
            <View style={[styles.progressFill, { width: `${(done / checks.length) * 100}%` }]} />
          </View>
        </View>
        <View style={styles.checkPills}>
          {checks.map((check) => (
            <CheckPill
              key={check}
              check={check}
              finished={progress[check]}
              selected={focus === check}
              allowed={progress[check] || check === next}
              onPress={() => openCheck(check)}
            />
          ))}
        </View>
      </View>
      {focus === 'otp' ? (
        <OtpCard code={code} refused={refused} onCode={enterCode} onMissing={onProblem} />
      ) : null}
      {focus === 'payment' ? (
        <PaymentCard
          orderId={trip.orderId}
          amount={rupees(trip.payable)}
          onCollect={onCollect}
          onPaid={setPaid}
          onNotice={onNotice}
        />
      ) : null}
      {focus === 'receiver' ? (
        <ReceiverCard
          name={receiverName(trip)}
          choice={receiver}
          familyName={familyName}
          prescription={trip.requiresPrescription}
          onChoose={(choice) => {
            setReceiver(choice);
            setOpened(choice === 'family' ? 'receiver' : null);
          }}
          onFamilyName={(value) => setFamilyName(value.slice(0, familyNameMax))}
        />
      ) : null}
      {focus === 'photoId' ? (
        <PhotoIdCard
          name={receivingName(trip, receiver, familyName)}
          kind={idKind}
          digits={idTail}
          matched={idMatch}
          onKind={setIdKind}
          onDigits={(value) => setIdTail(digitsOnly(value, otpLength))}
          onMatch={() => setIdMatch((current) => !current)}
        />
      ) : null}
      {focus === 'photo' ? (
        <HandoverPhotoCard
          uri={uri}
          onTake={() => {
            void photograph();
          }}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={orderTrackingCustomerProblem}
        onPress={onProblem}
      >
        {(state) => (
          <View style={trackingPressStyle(styles.problem, state)}>
            <Icon name="alert" size={20} color={semantic.text} />
            <View style={styles.problemCopy}>
              <Text style={styles.checkTitle}>{orderTrackingCustomerProblem}</Text>
            </View>
            <Icon name="chev-r" size={18} color={semantic.textMuted} />
          </View>
        )}
      </Pressable>
      <SlideToConfirm
        label={orderTrackingDelivered}
        enabled={done === checks.length && !busy}
        onConfirm={finish}
      />
    </View>
  );
}

function CustomerCard({
  trip,
  onOpen,
}: {
  trip: PharmacyTrip;
  onOpen: (url: string | null) => void;
}) {
  const drop = trip.drop;
  const name = drop.name.trim() || orderTrackingCustomer;
  const callUrl = pharmacyTel(drop.phone);
  const mapsUrl = mapsDestinationUrl(drop);
  return (
    <View style={styles.card}>
      <View style={styles.store}>
        <View style={styles.homeMark}>
          <Icon name="home" size={20} color={semantic.textOnBrand} />
        </View>
        <View style={styles.storeCopy}>
          <Text numberOfLines={1} style={styles.storeName}>
            {name}
          </Text>
          {drop.address ? (
            <Text numberOfLines={2} color={semantic.textMuted} style={styles.subtitle}>
              {drop.address}
            </Text>
          ) : null}
          {drop.landmark ? (
            <Text numberOfLines={1} color={semantic.textSecondary} style={styles.landmark}>
              {orderTrackingLandmark(drop.landmark)}
            </Text>
          ) : null}
        </View>
      </View>
      {drop.note ? (
        <View style={styles.noteBox}>
          <View style={styles.noteIcon}>
            <Icon name="chat" size={18} color={gold.ink} />
          </View>
          <View style={styles.noteCopy}>
            <Text color={gold.ink} style={styles.noteTitle}>
              {orderTrackingCustomerNote}
            </Text>
            <Text color={semantic.textSecondary} style={styles.noteBody}>
              {drop.note}
            </Text>
          </View>
        </View>
      ) : null}
      <View style={styles.door}>
        <DoorButton
          label={orderTrackingCallCustomer}
          url={callUrl}
          filled={false}
          icon="phone"
          onOpen={onOpen}
        />
        <DoorButton
          label={orderTrackingNavigate}
          url={mapsUrl}
          filled
          icon="navigate"
          onOpen={onOpen}
        />
      </View>
    </View>
  );
}

function DoorButton({
  label,
  url,
  filled,
  icon,
  onOpen,
}: {
  label: string;
  url: string | null;
  filled: boolean;
  icon: 'phone' | 'navigate';
  onOpen: (url: string | null) => void;
}) {
  return (
    <View style={styles.actionSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !url }}
        disabled={!url}
        onPress={() => onOpen(url)}
      >
        {(state) => (
          <View
            style={trackingPressStyle(
              [styles.action, filled ? styles.navigate : styles.call, styles.doorAction],
              state,
            )}
          >
            <View style={styles.actionIcon}>
              {icon === 'navigate' ? (
                <NavigateIcon />
              ) : (
                <Icon name={icon} size={18} color={brand.forest} />
              )}
            </View>
            <Text
              numberOfLines={1}
              color={filled ? semantic.textOnBrand : brand.forest}
              style={styles.actionLabel}
            >
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

function OtpCard({
  code,
  refused,
  onCode,
  onMissing,
}: {
  code: string;
  refused: boolean;
  onCode: (value: string) => void;
  onMissing: () => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.storeName}>{orderTrackingOtp}</Text>
      <Text color={semantic.textMuted} style={styles.subtitle}>
        {orderTrackingOtpHint}
      </Text>
      <View style={styles.otpWrap}>
        <View pointerEvents="none" style={styles.otpRow}>
          {Array.from({ length: otpLength }, (_, index) => {
            const digit = code[index] ?? '';
            const active = index === code.length && code.length < otpLength;
            return (
              <View key={index} style={[styles.otpBox, active ? styles.otpBoxOn : null]}>
                {digit ? <Text style={styles.otpDigit}>{digit}</Text> : null}
              </View>
            );
          })}
        </View>
        <TextInput
          value={code}
          onChangeText={onCode}
          keyboardType="number-pad"
          inputMode="numeric"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          autoCorrect={false}
          spellCheck={false}
          caretHidden
          maxLength={otpLength + 4}
          accessibilityLabel={orderTrackingOtp}
          style={styles.otpInput}
        />
      </View>
      {otpRejected(code, refused) ? (
        <Text color={semantic.danger} style={styles.subtitle}>
          {orderTrackingOtpWrong}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={orderTrackingOtpMissing}
        onPress={onMissing}
      >
        {(state) => (
          <View style={trackingPressStyle(styles.otpMiss, state)}>
            <Text color={brand.green} style={styles.otpLink}>
              {orderTrackingOtpMissing}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

function ReceiverCard({
  name,
  choice,
  familyName,
  prescription,
  onChoose,
  onFamilyName,
}: {
  name: string;
  choice: ReceiverChoice | null;
  familyName: string;
  prescription: boolean;
  onChoose: (choice: ReceiverChoice) => void;
  onFamilyName: (value: string) => void;
}) {
  const first = givenName(name, orderTrackingCustomer);
  return (
    <View style={styles.card}>
      <Text style={styles.storeName}>{orderTrackingReceiver}</Text>
      <View style={styles.segment}>
        <Segment
          label={first}
          selected={choice === 'customer'}
          onPress={() => onChoose('customer')}
        />
        <Segment
          label={orderTrackingReceiverFamily}
          selected={choice === 'family'}
          onPress={() => onChoose('family')}
        />
      </View>
      {choice === 'family' ? (
        <View style={styles.idField}>
          <Text color={semantic.textSecondary} style={styles.fieldLabel}>
            {orderTrackingReceiverName}
          </Text>
          <TextInput
            value={familyName}
            onChangeText={onFamilyName}
            autoCapitalize="words"
            autoCorrect={false}
            spellCheck={false}
            maxLength={familyNameMax}
            placeholder={orderTrackingReceiverNamePlaceholder}
            placeholderTextColor={semantic.textFaint}
            accessibilityLabel={orderTrackingReceiverName}
            style={styles.idInput}
          />
        </View>
      ) : null}
      <Text color={semantic.textSecondary} style={styles.subtitle}>
        {orderTrackingReceiverHint(name, prescription)}
      </Text>
    </View>
  );
}

function PhotoIdCard({
  name,
  kind,
  digits,
  matched,
  onKind,
  onDigits,
  onMatch,
}: {
  name: string;
  kind: PhotoIdKind;
  digits: string;
  matched: boolean;
  onKind: (kind: PhotoIdKind) => void;
  onDigits: (value: string) => void;
  onMatch: () => void;
}) {
  const matchLabel = orderTrackingIdMatch(name);
  return (
    <View style={styles.idCard}>
      <View style={styles.store}>
        <Icon name="alert" size={20} color={semantic.danger} />
        <View style={styles.storeCopy}>
          <Text style={styles.storeName}>{orderTrackingPhotoId}</Text>
        </View>
      </View>
      <Text color={semantic.textSecondary} style={styles.subtitle}>
        {orderTrackingPhotoIdHint}
      </Text>
      <View style={styles.segment}>
        <Segment
          label={orderTrackingIdAadhaar}
          selected={kind === 'aadhaar'}
          onPress={() => onKind('aadhaar')}
        />
        <Segment
          label={orderTrackingIdLicence}
          selected={kind === 'licence'}
          onPress={() => onKind('licence')}
        />
        <Segment
          label={orderTrackingIdVoter}
          selected={kind === 'voter'}
          onPress={() => onKind('voter')}
        />
      </View>
      <View style={styles.idField}>
        <Text color={semantic.textSecondary} style={styles.fieldLabel}>
          {orderTrackingIdDigits}
        </Text>
        <TextInput
          value={digits}
          onChangeText={onDigits}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={otpLength + 4}
          placeholder={orderTrackingIdPlaceholder}
          placeholderTextColor={semantic.textFaint}
          accessibilityLabel={orderTrackingIdDigits}
          style={styles.idInput}
        />
      </View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={matchLabel}
        accessibilityState={{ checked: matched }}
        onPress={onMatch}
      >
        {(state) => (
          <View style={trackingPressStyle(styles.tickRow, state)}>
            <View style={[styles.tick, matched ? styles.tickOn : null]}>
              {matched ? <Icon name="check" size={16} color={semantic.textOnBrand} /> : null}
            </View>
            <View style={styles.problemCopy}>
              <Text style={styles.checkTitle}>{matchLabel}</Text>
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

function HandoverPhotoCard({ uri, onTake }: { uri: string | null; onTake: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.store}>
        <View style={styles.photoMark}>
          {uri ? (
            <Image accessible={false} source={{ uri }} style={styles.handoverShot} />
          ) : (
            <Icon name="camera" size={20} color={semantic.textOnBrand} />
          )}
        </View>
        <View style={styles.storeCopy}>
          <Text style={styles.checkTitle}>{orderTrackingHandoverPhoto}</Text>
          <Text color={semantic.textMuted} style={styles.subtitle}>
            {orderTrackingHandoverPhotoHint}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={orderTrackingTake}
          onPress={onTake}
        >
          {(state) => (
            <View style={trackingPressStyle(styles.take, state)}>
              <Icon name="camera" size={18} color={semantic.textOnBrand} />
              <Text color={semantic.textOnBrand} style={styles.actionLabel}>
                {orderTrackingTake}
              </Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function Segment({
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
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.segmentTab}
    >
      {(state) => (
        <View
          style={trackingPressStyle(
            [styles.segmentFace, selected ? styles.segmentOn : null],
            state,
          )}
        >
          <Text
            numberOfLines={1}
            color={selected ? brand.forest : semantic.textMuted}
            style={styles.segmentLabel}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function receiverName(trip: PharmacyTrip): string {
  return trip.drop.name.trim() || orderTrackingCustomer;
}

function receivingName(
  trip: PharmacyTrip,
  choice: ReceiverChoice | null,
  familyName: string,
): string {
  if (choice === 'family') return receiverNameValue(familyName);
  return receiverName(trip);
}

function PaymentCard({
  orderId,
  amount,
  onCollect,
  onPaid,
  onNotice,
}: {
  orderId: string;
  amount: string;
  onCollect: () => Promise<DoorstepPayment>;
  onPaid: (paid: boolean) => void;
  onNotice: (message: string | null) => void;
}) {
  const collectRef = useRef(onCollect);
  const paidRef = useRef(onPaid);
  const noticeRef = useRef(onNotice);
  collectRef.current = onCollect;
  paidRef.current = onPaid;
  noticeRef.current = onNotice;
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    return startCollectionWatch({
      orderId,
      collect: () => collectRef.current(),
      registered: riderPushRegistered,
      subscribe: subscribePaymentCollected,
      onPayment: (payment) => {
        const settled = payment.status === 'PAID';
        setQr(settled ? null : payment.qrcode);
        paidRef.current(settled);
        if (settled) noticeRef.current(null);
      },
      onError: (caught) => noticeRef.current(errorDetail(caught)),
    });
  }, [orderId]);

  return (
    <View style={styles.card}>
      <Text style={styles.storeName}>{orderTrackingPayment}</Text>
      <Text color={semantic.textSecondary} style={styles.subtitle}>
        {`${orderTrackingPaymentHint} ${amount}`}
      </Text>
      {qr ? (
        <Image accessibilityLabel={orderTrackingPaymentQr} source={{ uri: qr }} style={styles.qr} />
      ) : null}
    </View>
  );
}

const checkIcons: Record<HandoverCheck, IconName> = {
  otp: 'shield',
  payment: 'upi',
  receiver: 'user',
  photoId: 'id',
  photo: 'camera',
};

function CheckPill({
  check,
  finished,
  selected,
  allowed,
  onPress,
}: {
  check: HandoverCheck;
  finished: boolean;
  selected: boolean;
  allowed: boolean;
  onPress: () => void;
}) {
  const current = selected && !finished;
  const labelColor = finished ? brand.green700 : current ? brand.forest : semantic.textMuted;
  const markColor = finished ? semantic.textOnBrand : current ? gold.ink : semantic.textFaint;
  return (
    <View style={styles.checkPillSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={checkLabel(check)}
        accessibilityState={{ disabled: !allowed, selected: finished }}
        disabled={!allowed}
        onPress={onPress}
      >
        {(state) => (
          <View
            style={trackingPressStyle(
              [
                styles.checkPill,
                finished ? styles.checkPillDone : null,
                current ? styles.checkPillOn : null,
                selected && finished ? styles.checkPillOpen : null,
                allowed ? null : styles.checkPillLocked,
              ],
              state,
            )}
          >
            <View
              style={[
                styles.checkMark,
                finished ? styles.checkMarkDone : null,
                current ? styles.checkMarkOn : null,
              ]}
            >
              <Icon name={finished ? 'check' : checkIcons[check]} size={14} color={markColor} />
            </View>
            <Text numberOfLines={1} color={labelColor} style={styles.checkPillLabel}>
              {checkLabel(check)}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

function checkLabel(check: HandoverCheck): string {
  if (check === 'otp') return handoverCheckOtp;
  if (check === 'payment') return handoverCheckPayment;
  if (check === 'receiver') return handoverCheckReceiver;
  if (check === 'photoId') return handoverCheckPhotoId;
  return handoverCheckPhoto;
}

function NavigateIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 11 22 2l-9 19-2-8-8-2z"
        stroke={semantic.textOnBrand}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
