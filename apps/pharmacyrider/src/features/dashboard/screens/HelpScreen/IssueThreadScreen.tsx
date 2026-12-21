import { Button, Icon, Spinner, Text } from '@medmate/base-components';
import { semantic } from '@medmate/theme';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { ApiError } from '../../../../services/api/problem';
import { createSupportApi, type SupportApi } from '../../api/support.api';
import type { SupportCase, SupportPhoto } from '../../types/support';
import {
  helpBack,
  issuesAttach,
  issuesCamera,
  issuesFailed,
  issuesLoading,
  issuesMarkResolved,
  issuesMessagePlaceholder,
  issuesPhoto,
  issuesPhotoDenied,
  issuesRemovePhoto,
  issuesResolved,
  issuesSend,
  issuesTitle,
  tryAgain,
} from '../../utils/copy';
import { composerPadding, useKeyboardInset } from '../../utils/support-keyboard';
import { pickSupportPhoto } from '../../utils/support-photo';
import { useSupportStream } from '../../utils/support-stream';
import {
  appendMessage,
  supportAssignee,
  supportClock,
  supportInitial,
  supportPhotoSource,
  supportStatusLabel,
} from '../../utils/support';
import { threadStyles as styles } from './IssueThreadScreen.styles';

export function IssueThreadScreen({
  token,
  caseId,
  accountId,
  api,
  onBack,
}: {
  token: string;
  caseId: string;
  accountId: string;
  api?: SupportApi;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
  const client = useMemo(() => api ?? createSupportApi(configuredApiBaseUrl()), [api]);
  const [item, setItem] = useState<SupportCase | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<SupportPhoto | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    void attempt; // retry changes this so the focused screen loads again
    let active = true;
    setPhase((current) => (current === 'ready' ? current : 'loading'));
    void client.read(token, caseId).then(
      (detail) => {
        if (!active) return;
        setItem(detail);
        setPhase('ready');
        setError(null);
      },
      (caught: unknown) => {
        if (!active) return;
        setPhase('failed');
        setError(caught instanceof ApiError ? caught.detail : issuesFailed);
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, caseId, client, token]);

  useFocusEffect(load);
  useSupportStream(token || null, () => setAttempt((value) => value + 1));

  async function attach(source: 'library' | 'camera') {
    const picked = await pickSupportPhoto(source);
    if (picked.kind === 'photo') {
      setPhoto(picked.photo);
      setError(null);
      return;
    }
    if (picked.kind === 'denied') setError(issuesPhotoDenied);
  }

  async function send() {
    const body = text.trim();
    setBusy(true);
    setError(null);
    try {
      const message = await client.send(token, caseId, body, photo ?? undefined);
      setItem((current) => appendMessage(current, message));
      setText('');
      setPhoto(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : issuesFailed);
    } finally {
      setBusy(false);
    }
  }

  async function resolve() {
    setBusy(true);
    setError(null);
    try {
      setItem(await client.resolve(token, caseId));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : issuesFailed);
    } finally {
      setBusy(false);
    }
  }

  const resolved = item?.status === 'resolved';
  const assignee = item ? supportAssignee(item.assigneeName) : null;
  const canSend = Boolean(text.trim() || photo) && !busy;
  const title = item?.subject ?? issuesTitle;

  return (
    <View style={[styles.screen, { paddingBottom: keyboard }]}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.bar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={helpBack}
            onPress={onBack}
            style={styles.back}
          >
            <Icon name="chev-l" size={22} color={semantic.textOnBrand} />
          </Pressable>
          <View style={styles.avatar}>
            <Text variant="headline" color={semantic.textOnBrand}>
              {supportInitial(item?.subject ?? 'I')}
            </Text>
          </View>
          <View style={styles.titles}>
            <Text variant="headline" color={semantic.textOnBrand} numberOfLines={1}>
              {title}
            </Text>
            {item ? (
              <Text variant="caption1" color={semantic.textOnBrand} numberOfLines={1}>
                {assignee ?? supportStatusLabel(item.status)}
              </Text>
            ) : null}
          </View>
          {token && item && !resolved ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={issuesMarkResolved}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={() => void resolve()}
              style={styles.resolve}
            >
              <Text variant="caption1" color={semantic.textOnBrand}>
                {issuesMarkResolved}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <ScrollView
        style={styles.threadScroll}
        contentContainerStyle={styles.thread}
        keyboardShouldPersistTaps="handled"
      >
        {!token ? <Text variant="body">{issuesFailed}</Text> : null}
        {token && phase === 'loading' && !item ? <Spinner label={issuesLoading} /> : null}
        {token && phase === 'failed' ? (
          <View style={styles.center}>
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
        {(item?.messages ?? []).map((message) => {
          const mine = message.authorId === accountId;
          return (
            <View key={message.id} style={mine ? styles.mine : styles.theirs}>
              {mine ? null : (
                <Text variant="caption1" color={semantic.textMuted}>
                  {message.authorName || 'Support'}
                </Text>
              )}
              <View style={mine ? styles.bubbleMine : styles.bubbleTheirs}>
                {message.imageUrl ? (
                  <Image
                    accessibilityLabel={issuesPhoto}
                    source={supportPhotoSource(message.imageUrl, token, configuredApiBaseUrl())}
                    style={styles.photo}
                  />
                ) : null}
                {message.body ? (
                  <Text variant="body" color={mine ? semantic.textOnBrand : semantic.text}>
                    {message.body}
                  </Text>
                ) : null}
                <Text
                  variant="caption1"
                  color={mine ? semantic.textOnBrand : semantic.textMuted}
                  style={styles.time}
                >
                  {supportClock(message.createdAt)}
                </Text>
              </View>
            </View>
          );
        })}
        {error && phase === 'ready' ? (
          <Text variant="footnote" color={semantic.danger}>
            {error}
          </Text>
        ) : null}
        {resolved ? (
          <Text variant="footnote" style={styles.resolved}>
            {issuesResolved}
          </Text>
        ) : null}
      </ScrollView>
      {token && item && !resolved ? (
        <View style={[styles.dock, { paddingBottom: composerPadding(keyboard, insets.bottom) }]}>
          {photo ? (
            <View style={styles.preview}>
              <Image
                accessibilityLabel={issuesPhoto}
                source={{ uri: photo.uri }}
                style={styles.previewImage}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={issuesRemovePhoto}
                onPress={() => setPhoto(null)}
                style={styles.icon}
              >
                <Icon name="x" size={18} color={semantic.text} />
              </Pressable>
            </View>
          ) : null}
          <View style={styles.composer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={issuesAttach}
              onPress={() => void attach('library')}
              style={styles.icon}
            >
              <Icon name="image" size={22} color={semantic.textSecondary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={issuesCamera}
              onPress={() => void attach('camera')}
              style={styles.icon}
            >
              <Icon name="camera" size={22} color={semantic.textSecondary} />
            </Pressable>
            <TextInput
              accessibilityLabel={issuesMessagePlaceholder}
              value={text}
              placeholder={issuesMessagePlaceholder}
              placeholderTextColor={semantic.textFaint}
              onChangeText={setText}
              multiline
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={issuesSend}
              accessibilityState={{ disabled: !canSend }}
              disabled={!canSend}
              onPress={() => void send()}
              style={[styles.send, canSend ? null : styles.sendOff]}
            >
              <Icon name="chev-r" size={20} color={semantic.textOnBrand} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
