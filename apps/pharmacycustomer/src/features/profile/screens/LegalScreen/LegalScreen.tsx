import { Dialog, Icon, Text, useTheme, Pressable } from '@medmate/base-components';
import { brand } from '@medmate/theme';
import { useState } from 'react';
import { View } from 'react-native';

import { AccountFrame } from '../../components/AccountFrame';
import { AccountGroup, AccountRow, RowDivider } from '../../components/AccountRow';
import { useAccountStyles } from '../../components/account.styles';
import {
  deleteAccount,
  deleteMessage,
  deleteTitle,
  deleteYourAccount,
  helpRow,
  keepAccount,
  legalCompany,
  legalDraft,
  legalUpdated,
  onThisPage,
  otherPolicies,
  paymentsAndRefunds,
  policyQuestions,
  policyQuestionsDetail,
  privacyPolicy,
} from '../../utils/copy';

export type LegalDocument = 'terms' | 'privacy' | 'payments';

const documents: Record<
  LegalDocument,
  { title: string; sections: { id: string; title: string; body: string }[] }
> = {
  terms: {
    title: 'Terms and Conditions',
    sections: [
      {
        id: '01',
        title: 'What MedMate is',
        body: 'MedMate is a technology platform. Medicines and health products are sold and dispensed by independent licensed pharmacies. Each pharmacy is responsible for what it dispenses; MedMate is responsible for the platform, delivery coordination and support.',
      },
      {
        id: '02',
        title: 'Who can use it',
        body: 'You must be 18 or older and provide a working mobile number. Keep your login code private.',
      },
      {
        id: '05',
        title: 'Prescriptions',
        body: 'Prescription-only medicines are dispensed only against a valid prescription checked by a registered pharmacist. We do not supply medicines that the law bans from online sale. Giving a false or altered prescription is an offence and may lead to account closure.',
      },
      {
        id: '06',
        title: 'Doctor consults',
        body: 'Consults are with registered medical practitioners and follow the Telemedicine Practice Guidelines [to be confirmed]. They are not for emergencies. In an emergency call 112 or go to the nearest hospital.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        id: '01',
        title: 'What we keep',
        body: 'Your mobile number, profile, addresses, prescriptions, family details and medicine schedule stay on your account so they are on every device you sign in on.',
      },
      {
        id: '02',
        title: 'How it is used',
        body: 'Health information is used to fill orders and reminders you start. It is not used for ads. Offers are optional and off unless you turn them on.',
      },
    ],
  },
  payments: {
    title: 'Payments and Refunds',
    sections: [
      {
        id: '01',
        title: 'How you pay',
        body: 'Cash on Delivery for now. MedMate never stores card numbers, CVV or UPI PIN.',
      },
      {
        id: '02',
        title: 'MedMate Money',
        body: 'Referral rewards are added to MedMate Money and can be used at checkout.',
      },
    ],
  },
};

export function LegalScreen({
  document,
  onBack,
  onOpen,
  onHelp,
  onDelete,
}: {
  document: LegalDocument;
  onBack: () => void;
  onOpen: (document: LegalDocument) => void;
  onHelp: () => void;
  onDelete: () => void;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  const page = documents[document];
  const [contents, setContents] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const others = (['privacy', 'payments', 'terms'] as const).filter((item) => item !== document);

  return (
    <AccountFrame
      title={page.title}
      onBack={onBack}
      header={
        <View style={styles.headerCopy}>
          <Text variant="title1" color={semantic.textOnBrand}>
            {page.title === 'Terms and Conditions'
              ? 'The rules for using MedMate, and what you allow us to use'
              : page.title}
          </Text>
          <View style={styles.phoneRow}>
            <Icon name="clock" size={14} color={semantic.textOnBrand} />
            <Text variant="caption1" color={semantic.textOnBrand}>
              {legalUpdated}
            </Text>
          </View>
          <Text variant="caption1" color={semantic.textOnBrand}>
            {legalCompany}
          </Text>
        </View>
      }
    >
      <View style={[styles.note, styles.noteGold]}>
        <Icon name="info" size={16} color={semantic.savings} />
        <Text variant="footnote" color={semantic.savings} style={styles.noteCopy}>
          {legalDraft}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={onThisPage}
        onPress={() => setContents((open) => !open)}
        style={[styles.card, styles.row]}
      >
        <Icon name="info" size={16} color={semantic.textAccent} />
        <Text variant="subheadlineEmphasized" style={{ flex: 1 }}>
          {onThisPage}
        </Text>
        <Icon name="chev-d" size={16} color={semantic.textMuted} />
      </Pressable>
      {contents
        ? page.sections.map((section) => (
            <Text key={section.id} variant="footnote">
              {section.id} {section.title}
            </Text>
          ))
        : null}
      {page.sections.map((section) => (
        <View key={section.id} style={styles.card}>
          <Text variant="captionStrong" color={semantic.textAccent}>
            {section.id}
          </Text>
          <Text variant="headline">{section.title}</Text>
          <Text variant="footnote">{section.body}</Text>
        </View>
      ))}
      <View style={[styles.card, { backgroundColor: brand.forest, borderColor: brand.forest }]}>
        <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
          {policyQuestions}
        </Text>
        <Text variant="caption1" color={semantic.textOnBrand}>
          {policyQuestionsDetail}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={helpRow} onPress={onHelp}>
          <Text variant="footnoteEmphasized" color={brand.gold}>
            {helpRow}
          </Text>
        </Pressable>
      </View>
      <AccountGroup title={otherPolicies}>
        {others.map((item, index) => (
          <View key={item}>
            {index > 0 ? <RowDivider /> : null}
            <AccountRow
              title={titleFor(item)}
              icon={item === 'payments' ? 'card' : 'shield'}
              onPress={() => onOpen(item)}
            />
          </View>
        ))}
        <RowDivider />
        <AccountRow title={deleteYourAccount} icon="trash" onPress={() => setConfirmDelete(true)} />
      </AccountGroup>
      <Dialog
        visible={confirmDelete}
        tone="danger"
        icon="trash"
        title={deleteTitle}
        message={deleteMessage}
        confirmLabel={deleteAccount}
        cancelLabel={keepAccount}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDelete();
        }}
      />
    </AccountFrame>
  );
}

function titleFor(document: LegalDocument): string {
  if (document === 'privacy') return privacyPolicy;
  if (document === 'payments') return paymentsAndRefunds;
  return 'Terms and Conditions';
}
