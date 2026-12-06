import { Button, Icon, Text, TextField } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  browseAccent,
  browseLead,
  contactSupport,
  faqAccent,
  faqLead,
  helpEmergencyNote,
  helpHeadlineAccent,
  helpHeadlineLead,
  helpSearch,
  helpTitle,
  stillNeedHelp,
  stillNeedHelpBody,
} from '../../utils/copy';
import { HelpFrame } from './HelpFrame';
import { helpStyles as styles } from './HelpScreen.styles';
import { helpTopicRows, openedQuestion, visibleFaqs } from './help';

export function HelpScreen({ onBack, onSupport }: { onBack: () => void; onSupport: () => void }) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('Orders');
  const [open, setOpen] = useState<string | null>('Why am I not getting orders?');
  const shown = visibleFaqs(topic, query);

  return (
    <HelpFrame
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
          <TextField label="" value={query} placeholder={helpSearch} onChangeText={setQuery} />
        </View>
      }
    >
      <Text variant="headline">
        {browseLead}
        <Text variant="headline" color={brand.green}>
          {browseAccent}
        </Text>
      </Text>
      <View style={styles.group}>
        {helpTopicRows().map((row) => (
          <View key={row.map((item) => item.label).join('-')} style={styles.topicRow}>
            {row.map((item) => {
              const selected = topic === item.label;
              return (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setTopic(item.label);
                    setOpen(openedQuestion(item.label));
                  }}
                  style={[styles.topic, selected ? styles.topicOn : null]}
                >
                  <View style={[styles.topicIcon, selected ? styles.topicIconOn : null]}>
                    <Icon
                      name={item.icon}
                      size={18}
                      color={selected ? semantic.textOnBrand : brand.forest}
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
          <Text variant="headline" color={brand.green}>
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
                <Icon
                  name="chev-d"
                  size={18}
                  color={semantic.textMuted}
                  style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}
                />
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
        <Text variant="footnote" color={semantic.danger}>
          {helpEmergencyNote}
        </Text>
      </View>
      <Button
        label={contactSupport}
        tone="forest"
        size="large"
        onPress={onSupport}
        style={styles.support}
      />
    </HelpFrame>
  );
}
