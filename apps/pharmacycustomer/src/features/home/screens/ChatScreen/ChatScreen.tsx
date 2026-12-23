import { Button, Spinner, Text, TextField } from '@medmate/base-components';
import { semantic } from '@medmate/theme';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
import { ApiError } from '../../../../services/api/problem';
import { createSupportApi, type SupportApi } from '../../api/support.api';
import type { SupportCase } from '../../types/support';
import {
  chatCancel,
  chatDetails,
  chatDetailsPlaceholder,
  chatEmpty,
  chatEmptyBody,
  chatFailed,
  chatLoading,
  chatOpen,
  chatRaise,
  chatSignIn,
  chatStart,
  chatSubject,
  chatSubjectPlaceholder,
  chatSubmit,
  chatTitle,
  tryAgain,
} from '../../utils/copy';
import { useSupportStream } from '../../utils/support-stream';
import {
  customerIssueCategories,
  supportAssignee,
  supportInitial,
  supportStatusLabel,
  supportTimeAgo,
} from '../../utils/support';
import { chatStyles as styles } from './ChatScreen.styles';
import { KeyboardLift } from '../../../../shared/components/KeyboardLift/KeyboardLift';

export function ChatScreen({
  api,
  onOpen,
}: {
  api?: SupportApi;
  onOpen: (caseId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const client = useMemo(() => api ?? createSupportApi(configuredApiBaseUrl()), [api]);
  const [rows, setRows] = useState<SupportCase[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<'chat' | 'ticket' | null>(null);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<string>(customerIssueCategories[0]);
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
        setError(caught instanceof ApiError ? caught.detail : chatFailed);
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, client, token]);

  useFocusEffect(load);
  useSupportStream(token, () => setAttempt((value) => value + 1));

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const created = await client.create(
        token as string,
        draft === 'ticket'
          ? { kind: 'ticket', subject: subject.trim(), category, details: details.trim() }
          : { kind: 'chat', subject: subject.trim() },
      );
      setDraft(null);
      setSubject('');
      setDetails('');
      onOpen(created.id);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : chatFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardLift style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text variant="title1" color={semantic.textOnBrand}>
          {chatTitle}
        </Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        {!token ? (
          <Text variant="body" style={styles.inset}>
            {chatSignIn}
          </Text>
        ) : null}
        {token && phase === 'loading' ? <Spinner label={chatLoading} /> : null}
        {token && phase === 'failed' ? (
          <View style={styles.card}>
            <Text variant="body" style={styles.error}>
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
            <Text variant="headline">{chatEmpty}</Text>
            <Text variant="footnote">{chatEmptyBody}</Text>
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
          <Text variant="footnote" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {token ? (
          <View style={styles.actions}>
            <Button
              label={chatStart}
              tone="forest"
              size="large"
              onPress={() => setDraft('chat')}
              style={styles.action}
            />
            <Button
              label={chatRaise}
              tone="outline"
              size="large"
              onPress={() => setDraft('ticket')}
              style={styles.action}
            />
          </View>
        ) : null}
        {draft ? (
          <View style={styles.card}>
            <TextField
              label={chatSubject}
              value={subject}
              placeholder={chatSubjectPlaceholder}
              onChangeText={setSubject}
            />
            {draft === 'ticket' ? (
              <>
                <View style={styles.chips}>
                  {customerIssueCategories.map((item) => {
                    const selected = category === item;
                    return (
                      <Pressable
                        key={item}
                        accessibilityRole="button"
                        accessibilityLabel={item}
                        accessibilityState={{ selected }}
                        onPress={() => setCategory(item)}
                        style={[styles.chip, selected ? styles.chipOn : null]}
                      >
                        <Text
                          variant="footnoteEmphasized"
                          color={selected ? semantic.textOnBrand : semantic.text}
                          style={styles.chipLabel}
                        >
                          {item}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <TextField
                  label={chatDetails}
                  value={details}
                  placeholder={chatDetailsPlaceholder}
                  onChangeText={setDetails}
                />
              </>
            ) : null}
            <Button
              label={draft === 'ticket' ? chatSubmit : chatOpen}
              tone="forest"
              size="large"
              disabled={!subject.trim() || busy}
              onPress={() => void submit()}
            />
            <Button
              label={chatCancel}
              tone="muted"
              onPress={() => {
                setDraft(null);
                setSubject('');
                setDetails('');
              }}
            />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardLift>
  );
}
