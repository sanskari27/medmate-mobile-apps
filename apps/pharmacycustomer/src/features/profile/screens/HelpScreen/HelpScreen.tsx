import { Icon, Text, type IconName, useTheme } from '@medmate/base-components';
import { brand } from '@medmate/theme';
import { useState } from 'react';
import { Pressable, View, TextInput } from 'react-native';

import { AccountFrame } from '../../components/AccountFrame';
import { useAccountStyles } from '../../components/account.styles';
import {
  browseAccent,
  browseLead,
  emergencyNote,
  faqAccent,
  faqLead,
  grievanceAccent,
  grievanceBody,
  grievanceLater,
  grievanceLead,
  helpHeadlineAccent,
  helpHeadlineLead,
  helpSearch,
  helpTitle,
  privacyPolicy,
  stillNeedHelp,
  stillNeedHelpBody,
  termsShort,
} from '../../utils/copy';

const topics: { label: string; icon: IconName }[] = [
  { label: 'Orders', icon: 'bag' },
  { label: 'Delivery', icon: 'scooter' },
  { label: 'Prescriptions', icon: 'image' },
  { label: 'Payments & refunds', icon: 'wallet' },
  { label: 'Offers', icon: 'percent' },
  { label: 'Account & privacy', icon: 'user' },
];

const faqs: { question: string; answer: string }[] = [
  {
    question: 'How fast is delivery?',
    answer:
      'Most orders from a nearby pharmacy arrive in 12–30 minutes, depending on distance and stock.',
  },
  {
    question: 'What are the delivery charges?',
    answer:
      'The fee, if any, is shown before you pay. Orders above the minimum on that pharmacy are delivered free.',
  },
  {
    question: 'Can I order from two pharmacies at once?',
    answer: 'Each order comes from one pharmacy. Place a second order if you need another shop.',
  },
  {
    question: 'Can I cancel an order?',
    answer:
      'You can cancel until the pharmacy starts packing. After that, use the pharmacy number on the order page.',
  },
  {
    question: 'What if a medicine needs a prescription?',
    answer:
      'Upload a clear photo at checkout. If the law requires a consult, a doctor can call you before the pharmacy dispenses it.',
  },
  {
    question: 'How does the doctor call work?',
    answer:
      'A registered doctor calls the number on your profile, only about the medicines in that order.',
  },
  {
    question: 'Which payment methods can I use?',
    answer:
      'UPI, cards, and cash on delivery where the pharmacy offers it. The choices appear at checkout.',
  },
];

const topicRows = [topics.slice(0, 3), topics.slice(3)];

export function HelpScreen({
  onBack,
  onPolicy,
  onTerms,
}: {
  onBack: () => void;
  onPolicy: () => void;
  onTerms: () => void;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('Orders');
  const [open, setOpen] = useState<string | null>('How fast is delivery?');
  const shown = faqs.filter((item) =>
    item.question.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <AccountFrame
      title={helpTitle}
      onBack={onBack}
      header={
        <View style={styles.headerCopy}>
          <Text variant="title1" color={semantic.textOnBrand}>
            {helpHeadlineLead}
            <Text variant="title1" color={brand.gold}>
              {helpHeadlineAccent}
            </Text>
          </Text>
          <View style={styles.search}>
            <Icon name="search" size={20} color={semantic.textMuted} />
            <TextInput
              accessibilityLabel={helpSearch}
              value={query}
              placeholder={helpSearch}
              placeholderTextColor={semantic.textMuted}
              onChangeText={setQuery}
              style={styles.searchInput}
            />
          </View>
        </View>
      }
    >
      <Text variant="headline">
        {browseLead}
        <Text variant="headline" color={semantic.textAccent}>
          {browseAccent}
        </Text>
      </Text>
      <View style={styles.group}>
        {topicRows.map((row) => (
          <View key={row[0]?.label} style={styles.topicRow}>
            {row.map((item) => {
              const selected = topic === item.label;
              return (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected }}
                  onPress={() => setTopic(item.label)}
                  style={[styles.topic, selected ? styles.topicOn : null]}
                >
                  <View style={[styles.topicIcon, selected ? styles.topicIconOn : null]}>
                    <Icon
                      name={item.icon}
                      size={18}
                      color={selected ? semantic.textOnBrand : semantic.textBrand}
                    />
                  </View>
                  <Text
                    variant="footnoteEmphasized"
                    color={selected ? semantic.textOnBrand : semantic.text}
                    style={styles.topicLabel}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.card}>
        <Text variant="headline">
          {faqLead}
          <Text variant="headline" color={semantic.textAccent}>
            {faqAccent}
          </Text>
        </Text>
        {shown.map((item) => {
          const expanded = open === item.question;
          return (
            <View key={item.question} style={styles.faqItem}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.question}
                accessibilityState={{ expanded }}
                onPress={() =>
                  setOpen((current) => (current === item.question ? null : item.question))
                }
                style={styles.faqHead}
              >
                <Text variant="subheadlineEmphasized" style={styles.faqQuestion}>
                  {item.question}
                </Text>
                <View style={styles.faqMark}>
                  <Icon
                    name="chev-d"
                    size={16}
                    color={semantic.textAccent}
                    style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}
                  />
                </View>
              </Pressable>
              {expanded ? (
                <Text variant="footnote" color={semantic.textMuted} style={styles.faqAnswer}>
                  {item.answer}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <View style={styles.card}>
        <Text variant="headline">{stillNeedHelp}</Text>
        <Text variant="footnote">{stillNeedHelpBody}</Text>
      </View>
      <View style={styles.dangerNote}>
        <Icon name="alert" size={16} color={semantic.danger} />
        <Text variant="footnote" color={semantic.danger} style={styles.noteCopy}>
          {emergencyNote}
        </Text>
      </View>
      <View style={styles.card}>
        <Text variant="headline">
          {grievanceLead}
          <Text variant="headline" color={semantic.textAccent}>
            {grievanceAccent}
          </Text>
        </Text>
        <Text variant="footnote">{grievanceBody}</Text>
        <Text variant="caption1" color={semantic.textMuted}>
          {grievanceLater}
        </Text>
        <View style={styles.chips}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={privacyPolicy}
            onPress={onPolicy}
          >
            <Text variant="buttonSmall">{privacyPolicy}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={termsShort} onPress={onTerms}>
            <Text variant="buttonSmall">{termsShort}</Text>
          </Pressable>
        </View>
      </View>
    </AccountFrame>
  );
}
