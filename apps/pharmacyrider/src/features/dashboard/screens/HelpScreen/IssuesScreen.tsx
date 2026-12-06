import { Button, Spinner, Text, TextField } from '@medmate/base-components';
import { semantic } from '@medmate/theme';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { configuredApiBaseUrl } from '../../../../config/env';
import { ApiError } from '../../../../services/api/problem';
import { createSupportApi, type SupportApi } from '../../api/support.api';
import type { SupportCase } from '../../types/support';
import {
  issuesBody,
  issuesCancel,
  issuesDetails,
  issuesDetailsPlaceholder,
  issuesFailed,
  issuesLoading,
  issuesOpen,
  issuesRaise,
  issuesSignIn,
  issuesStart,
  issuesSubject,
  issuesSubjectPlaceholder,
  issuesSubmit,
  issuesTitle,
  tryAgain,
} from '../../utils/copy';
import {
  riderIssueCategories,
  supportAssignee,
  supportInitial,
  supportStatusLabel,
  supportTimeAgo,
} from '../../utils/support';
import { useSupportStream } from '../../utils/support-stream';
import { HelpFrame } from './HelpFrame';
import { helpStyles as styles } from './HelpScreen.styles';

export function IssuesScreen({
  token,
  api,
  onBack,
  onOpen,
}: {
  token: string;
  api?: SupportApi;
  onBack: () => void;
  onOpen: (caseId: string) => void;
}) {
  const client = useMemo(() => api ?? createSupportApi(configuredApiBaseUrl()), [api]);
  const [rows, setRows] = useState<SupportCase[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<'chat' | 'ticket' | null>(null);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<string>(riderIssueCategories[0]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    void attempt; // retry changes this so the focused screen loads again
    let active = true;
    setPhase('loading');
    setError(null);
    void client.list(token).then(
      (page) => {
        if (!active) return;
        setRows(page.cases);
        setPhase('ready');
      },
      (caught: unknown) => {
        if (!active) return;
        setRows([]);
        setPhase('failed');
        setError(caught instanceof ApiError ? caught.detail : issuesFailed);
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, client, token]);

  useFocusEffect(load);
  useSupportStream(token || null, () => setAttempt((value) => value + 1));

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const created = await client.create(
        token,
        draft === 'ticket'
          ? { kind: 'ticket', subject: subject.trim(), category, details: details.trim() }
          : { kind: 'chat', subject: subject.trim() },
      );
      setDraft(null);
      setSubject('');
      setDetails('');
      onOpen(created.id);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : issuesFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <HelpFrame title={issuesTitle} onBack={onBack}>
      {!token ? <Text variant="body">{issuesSignIn}</Text> : null}
      {token && phase === 'loading' ? <Spinner label={issuesLoading} /> : null}
      {token && phase === 'failed' ? (
        <View style={styles.card}>
          <Text variant="body" color={semantic.danger}>
            {error}
          </Text>
          <Button
            label={tryAgain}
            tone="outline"
            onPress={() => setAttempt((value) => value + 1)}
          />
        </View>
      ) : null}
      {token && phase === 'ready' && rows.length === 0 ? (
        <View style={styles.card}>
          <Text variant="body">{issuesBody}</Text>
        </View>
      ) : null}
      {token && phase === 'ready'
        ? rows.map((item) => {
            const assignee = supportAssignee(item.assigneeName);
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.subject}, ${item.ticketNumber}`}
                onPress={() => onOpen(item.id)}
                style={styles.row}
              >
                <View style={styles.avatar}>
                  <Text variant="headline" color={semantic.textOnBrand}>
                    {supportInitial(item.subject)}
                  </Text>
                </View>
                <View style={styles.rowMain}>
                  <View style={styles.rowTop}>
                    <Text variant="headline" numberOfLines={1} style={styles.rowTitle}>
                      {item.subject}
                    </Text>
                    <Text variant="caption1" color={semantic.textMuted}>
                      {supportTimeAgo(item.createdAt)}
                    </Text>
                  </View>
                  <Text variant="footnote" color={semantic.textMuted} numberOfLines={1}>
                    {item.ticketNumber} · {supportStatusLabel(item.status)}
                  </Text>
                  {assignee ? <Text variant="footnote">{assignee}</Text> : null}
                </View>
              </Pressable>
            );
          })
        : null}
      {token && error && phase === 'ready' ? (
        <Text variant="footnote" color={semantic.danger}>
          {error}
        </Text>
      ) : null}
      {token ? (
        <View style={styles.topicRow}>
          <Button label={issuesStart} tone="forest" size="large" onPress={() => setDraft('chat')} />
          <Button
            label={issuesRaise}
            tone="outline"
            size="large"
            onPress={() => setDraft('ticket')}
          />
        </View>
      ) : null}
      {draft ? (
        <View style={styles.card}>
          <TextField
            label={issuesSubject}
            value={subject}
            placeholder={issuesSubjectPlaceholder}
            onChangeText={setSubject}
          />
          {draft === 'ticket' ? (
            <>
              <View style={styles.chips}>
                {riderIssueCategories.map((item) => {
                  const selected = category === item;
                  return (
                    <Pressable
                      key={item}
                      accessibilityRole="button"
                      accessibilityLabel={item}
                      accessibilityState={{ selected }}
                      onPress={() => setCategory(item)}
                      style={[styles.topic, selected ? styles.topicOn : null]}
                    >
                      <Text
                        variant="footnoteEmphasized"
                        color={selected ? semantic.textOnBrand : semantic.text}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextField
                label={issuesDetails}
                value={details}
                placeholder={issuesDetailsPlaceholder}
                onChangeText={setDetails}
              />
            </>
          ) : null}
          <Button
            label={draft === 'ticket' ? issuesSubmit : issuesOpen}
            tone="forest"
            size="large"
            disabled={!subject.trim() || busy}
            onPress={() => void submit()}
          />
          <Button
            label={issuesCancel}
            tone="muted"
            onPress={() => {
              setDraft(null);
              setSubject('');
              setDetails('');
            }}
          />
        </View>
      ) : null}
    </HelpFrame>
  );
}
