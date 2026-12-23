import { useState } from 'react';
import { View } from 'react-native';
import { Button, Icon, Text, TextField, useTheme } from '@medmate/base-components';
import { brand } from '@medmate/theme';

import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { nationalDigits } from '../../../../utils/phone';
import { AccountFrame } from '../../components/AccountFrame';
import { useAccountStyles } from '../../components/account.styles';
import { registerInterest } from '../../store/profile.slice';
import { shownError } from '../../utils/profile';
import {
  areaLabel,
  areaPlaceholder,
  bengaluru,
  countryCode,
  fourSteps,
  howAccent,
  howLead,
  interestFailed,
  interestSaved,
  licensed,
  nowOnboarding,
  ownerMobile,
  partnerDisclaimer,
  partnerEyebrow,
  partnerHeadlineAccent,
  partnerHeadlineLead,
  partnerLead,
  partnerPhoneHint,
  partnerTitle,
  pharmaciesOnly,
  pharmacyName,
  pharmacyNamePlaceholder,
  registerAccent,
  registerInterest as registerLabel,
  registerLead,
  stepLabel,
  toGoLive,
  whatYouNeed,
  whyAccent,
  whyLead,
} from '../../utils/copy';

const reasons = [
  {
    title: 'Customers nearby',
    detail: 'People searching for medicines in your area see your shop and your stock.',
    icon: 'pin' as const,
    filled: true,
  },
  {
    title: 'Delivery coordinated',
    detail: 'MedMate arranges the rider to pick up from your counter. No fleet of your own.',
    icon: 'scooter' as const,
    filled: false,
  },
  {
    title: 'Your prices',
    detail: 'You set your own prices, within MRP.',
    icon: 'tag' as const,
    filled: false,
  },
  {
    title: 'Your customers',
    detail: 'Your customers stay yours. Orders carry your pharmacy’s name.',
    icon: 'user' as const,
    filled: false,
  },
];

const steps = [
  {
    title: 'Tell us about your shop',
    detail: 'Leave your details below. Our team calls you to explain how online orders work.',
    icon: 'chat' as const,
  },
  {
    title: 'Share your documents',
    detail:
      'Drug licence, GST and your registered pharmacist’s details, checked before you go live.',
    icon: 'image' as const,
  },
  {
    title: 'Set up your stock',
    detail: 'Add what you keep, with your prices, so customers see what is available.',
    icon: 'box' as const,
  },
  {
    title: 'Start getting orders',
    detail: 'Accept orders, pack them, and hand them to the rider.',
    icon: 'bag' as const,
  },
];

const needs = [
  { title: 'Drug licence', detail: 'Form 20/21 or 20B/21B, valid and in the shop’s name' },
  { title: 'GST registration', detail: 'GSTIN for the business' },
  {
    title: 'Registered pharmacist',
    detail: 'Name and State Pharmacy Council registration of the pharmacist on duty',
  },
  {
    title: 'Shop in Bengaluru',
    detail: 'A physical store with a counter the rider can collect from',
  },
  { title: 'Bank account', detail: 'In the business or owner’s name, for payments' },
];

export function PartnerScreen({ onBack }: { onBack: () => void }) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.profile.interestStatus);
  const error = useAppSelector((state) => state.profile.interestError);
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [phone, setPhone] = useState('');
  const ready =
    name.trim().length > 0 && area.trim().length > 0 && nationalDigits(phone).length === 10;

  return (
    <AccountFrame
      title={partnerTitle}
      onBack={onBack}
      header={
        <View style={styles.headerCopy}>
          <Text variant="eyebrow" color={brand.gold}>
            {partnerEyebrow}
          </Text>
          <Text variant="largeTitle" color={semantic.textOnBrand}>
            {partnerHeadlineLead}
            <Text variant="largeTitle" color={brand.gold}>
              {partnerHeadlineAccent}
            </Text>
          </Text>
          <Text variant="footnote" color={semantic.textOnBrand}>
            {partnerLead}
          </Text>
        </View>
      }
      footer={
        <Button
          label={registerLabel}
          tone="filled"
          disabled={!ready || status === 'loading'}
          onPress={() =>
            void dispatch(
              registerInterest({
                pharmacyName: name.trim(),
                area: area.trim(),
                phone: nationalDigits(phone),
              }),
            )
          }
        />
      }
    >
      <View style={styles.raised}>
        <View style={styles.split}>
          <Stat title={licensed} detail={pharmaciesOnly} />
          <View style={styles.rule} />
          <Stat title={bengaluru} detail={nowOnboarding} />
          <View style={styles.rule} />
          <Stat title={fourSteps} detail={toGoLive} />
        </View>
      </View>
      <Text variant="headline">
        {whyLead}
        <Text variant="headline" color={semantic.textAccent}>
          {whyAccent}
        </Text>
      </Text>
      <View style={styles.split}>
        {reasons.slice(0, 2).map((item) => (
          <Reason key={item.title} {...item} />
        ))}
      </View>
      <View style={styles.split}>
        {reasons.slice(2).map((item) => (
          <Reason key={item.title} {...item} />
        ))}
      </View>
      <View style={styles.card}>
        <Text variant="headline">
          {howLead}
          <Text variant="headline" color={semantic.textAccent}>
            {howAccent}
          </Text>
        </Text>
        {steps.map((item, index) => (
          <View key={item.title} style={styles.row}>
            <View
              style={[
                styles.step,
                { backgroundColor: index === 3 ? semantic.tintStrong : semantic.anchor },
              ]}
            >
              <Icon
                name={item.icon}
                size={20}
                color={index === 3 ? semantic.textAccent : semantic.textOnBrand}
              />
            </View>
            <View style={styles.rowCopy}>
              <Text variant="subheadlineEmphasized">{item.title}</Text>
              <Text variant="caption1" color={semantic.textMuted}>
                {item.detail}
              </Text>
            </View>
            <Text variant="eyebrow" color={semantic.textMuted}>
              {stepLabel(index + 1)}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.goldCard}>
        <Text variant="headline" color={brand.forest}>
          {whatYouNeed}
        </Text>
        {needs.map((item) => (
          <View key={item.title} style={styles.row}>
            <Icon name="check" size={16} color={brand.forest} />
            <View style={styles.rowCopy}>
              <Text variant="subheadlineEmphasized" color={brand.forest}>
                {item.title}
              </Text>
              <Text variant="caption1" color={brand.forest}>
                {item.detail}
              </Text>
            </View>
          </View>
        ))}
        <Text variant="caption1" color={brand.forest}>
          {partnerDisclaimer}
        </Text>
      </View>
      <View style={styles.card}>
        <Text variant="headline">
          {registerLead}
          <Text variant="headline" color={semantic.textAccent}>
            {registerAccent}
          </Text>
        </Text>
        <TextField
          label={pharmacyName}
          value={name}
          placeholder={pharmacyNamePlaceholder}
          onChangeText={setName}
        />
        <TextField
          label={areaLabel}
          value={area}
          placeholder={areaPlaceholder}
          onChangeText={setArea}
        />
        <Text variant="footnoteEmphasized">{ownerMobile}</Text>
        <View style={styles.row}>
          <Text variant="body">{countryCode}</Text>
          <View style={{ flex: 1 }}>
            <TextField
              label={ownerMobile}
              value={phone}
              placeholder="98450 12345"
              onChangeText={(value) => setPhone(nationalDigits(value))}
            />
          </View>
        </View>
        <Text variant="caption1" color={semantic.textMuted}>
          {partnerPhoneHint}
        </Text>
        {status === 'ready' ? <Text variant="footnote">{interestSaved}</Text> : null}
        {status === 'failed' ? (
          <Text variant="footnote" color={semantic.danger}>
            {shownError(error, interestFailed)}
          </Text>
        ) : null}
      </View>
    </AccountFrame>
  );
}

function Stat({ title, detail }: { title: string; detail: string }) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.stat}>
      <Text variant="subheadlineEmphasized" color={semantic.textBrand}>
        {title}
      </Text>
      <Text variant="caption1" color={semantic.textMuted}>
        {detail}
      </Text>
    </View>
  );
}

function Reason({
  title,
  detail,
  icon,
  filled,
}: {
  title: string;
  detail: string;
  icon: 'pin' | 'scooter' | 'tag' | 'user';
  filled: boolean;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  return (
    <View style={[styles.why, filled ? styles.whyOn : null]}>
      <Icon name={icon} size={22} color={filled ? semantic.textOnBrand : semantic.text} />
      <Text variant="subheadlineEmphasized" color={filled ? semantic.textOnBrand : semantic.text}>
        {title}
      </Text>
      <Text variant="caption1" color={filled ? semantic.textOnBrand : semantic.textMuted}>
        {detail}
      </Text>
    </View>
  );
}
