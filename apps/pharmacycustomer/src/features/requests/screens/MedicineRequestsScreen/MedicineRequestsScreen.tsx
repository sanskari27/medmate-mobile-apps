import {
  Button,
  Icon,
  Spinner,
  Text,
  themedStyles,
  useTheme,
  Pressable,
} from '@medmate/base-components';
import { brand, hairline, mint, radii, spacing, type Theme } from '@medmate/theme';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
import { ScreenHeader } from '../../../../shared/components/ScreenHeader/ScreenHeader';
import { ApiError } from '../../../../services/api/problem';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { backLabel } from '../../../prescriptions/utils/copy';
import { createRequestApi } from '../../api/request.api';
import type { MedicineRequestSummary, RequestStatus } from '../../types/request';
import {
  addToCart,
  cancelRequest,
  latestOpenRequest,
  prescriptionAnswer,
  prescriptionMeta,
  requestAnother,
  requestCartFailed,
  requestCount,
  requestDisclaimer,
  requestReference,
  requestSentBody,
  requestSentTitle,
  requestStatus,
  requestWaiting,
  requestsEmpty,
  requestsFailed,
  requestsLoading,
  requestsNav,
  requestsTitle,
  requestsTitleAccent,
  requestsTitleLead,
  requestsTitleTail,
  sentPhrase,
  tryAgain,
  wantedLabel,
  wantedWhen,
} from '../../utils/copy';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

const statusTone = ({
  gold,
  mint,
  semantic,
}: Theme): Record<RequestStatus, { fill: string; ink: string; bar: string; portion: number }> => ({
  pending: { fill: gold[100], ink: semantic.savings, bar: semantic.action, portion: 0.22 },
  completed: { fill: mint[100], ink: semantic.textAccent, bar: semantic.action, portion: 1 },
  rejected: {
    fill: semantic.dangerMuted,
    ink: semantic.danger,
    bar: semantic.danger,
    portion: 0.66,
  },
  cancelled: {
    fill: semantic.surfaceSunken,
    ink: semantic.textMuted,
    bar: semantic.textFaint,
    portion: 0.12,
  },
});

export function MedicineRequestsScreen() {
  const styles = useStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const api = useMemo(() => createRequestApi(configuredApiBaseUrl()), []);
  const [rows, setRows] = useState<MedicineRequestSummary[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    if (token === null) {
      setPhase('failed');
      setError('Sign in to continue');
      return;
    }
    void attempt; // retry changes this so the focused screen loads again
    let active = true;
    setPhase('loading');
    void api.list(token).then(
      (requests) => {
        if (!active) return;
        setRows(requests);
        setPhase('ready');
      },
      (caught: unknown) => {
        if (!active) return;
        setPhase('failed');
        setError(caught instanceof ApiError ? caught.detail : requestsFailed);
      },
    );
    return () => {
      active = false;
    };
  }, [api, attempt, token]);

  useFocusEffect(load);

  async function cancel(id: string) {
    try {
      await api.cancel(token as string, id);
      setAttempt((current) => current + 1);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : requestsFailed);
    }
  }

  async function cart(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await api.addToCart(token as string, id);
      navigation.navigate('Cart', undefined, { pop: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : requestCartFailed);
    } finally {
      setBusyId(null);
    }
  }

  const open = rows.filter((row) => row.status === 'pending').length;
  const openRequest = latestOpenRequest(rows);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader title={requestsNav} backLabel={backLabel} onBack={() => navigation.goBack()}>
        <View style={styles.headerCopy}>
          <Text variant="title1" color={semantic.textOnBrand} accessibilityLabel={requestsTitle}>
            {requestsTitleLead}
            <Text variant="title1" color={brand.gold}>
              {requestsTitleAccent}
            </Text>
            {requestsTitleTail}
          </Text>
          {phase === 'ready' ? (
            <Text variant="footnote" color={mint[200]}>
              {requestCount(open, rows.length)}
            </Text>
          ) : null}
        </View>
      </ScreenHeader>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {phase === 'loading' ? <Spinner label={requestsLoading} /> : null}
        {phase === 'failed' ? (
          <View style={styles.stack}>
            <Text variant="body">{error}</Text>
            <Button
              label={tryAgain}
              tone="outline"
              onPress={() => setAttempt((current) => current + 1)}
            />
          </View>
        ) : null}
        {phase === 'ready' && openRequest ? (
          <View style={styles.card}>
            <View style={styles.sentRow}>
              <View style={styles.check}>
                <Icon name="check" size={16} color={semantic.textOnBrand} />
              </View>
              <View style={styles.sentCopy}>
                <Text variant="headline">{requestSentTitle(openRequest.id)}</Text>
                <Text variant="footnote" color={semantic.textSecondary}>
                  {requestSentBody}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
        {phase === 'ready' ? (
          <Button
            label={requestAnother}
            icon="plus"
            tone="outline"
            size="large"
            onPress={() => navigation.navigate('MedicineRequest')}
          />
        ) : null}
        {phase === 'ready' && rows.length === 0 ? (
          <Text variant="body">{requestsEmpty}</Text>
        ) : null}
        {phase === 'ready'
          ? rows.map((row) => (
              <RequestCard
                key={row.id}
                row={row}
                busy={busyId !== null}
                onCancel={() => void cancel(row.id)}
                onAdd={() => void cart(row.id)}
              />
            ))
          : null}
        {error && phase === 'ready' ? (
          <Text variant="footnote" color={semantic.danger}>
            {error}
          </Text>
        ) : null}
        {phase === 'ready' ? (
          <View style={styles.note}>
            <Icon name="info" size={16} color={semantic.textMuted} />
            <Text variant="footnote" color={semantic.textMuted} style={styles.noteCopy}>
              {requestDisclaimer}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function RequestCard({
  row,
  busy,
  onCancel,
  onAdd,
}: {
  row: MedicineRequestSummary;
  busy: boolean;
  onCancel: () => void;
  onAdd: () => void;
}) {
  const styles = useStyles();
  const { semantic } = useTheme();
  const tone = statusTone(useTheme())[row.status];
  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <View style={styles.tile}>
          <Icon name="pill" size={18} color={semantic.textAccent} />
        </View>
        <View style={styles.identityCopy}>
          <Text variant="headline">
            {row.name} × {row.qty}
          </Text>
          <Text variant="footnote" color={semantic.textMuted}>
            {requestReference(row.id)} · {sentPhrase(row.createdAt)}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: tone.fill }]}>
          <Text variant="captionStrong" color={tone.ink}>
            {requestStatus(row.status)}
          </Text>
        </View>
      </View>
      <View style={styles.track}>
        <View
          style={[styles.trackFill, { backgroundColor: tone.bar, width: `${tone.portion * 100}%` }]}
        />
      </View>
      <Text variant="footnote" color={semantic.textSecondary}>
        {requestWaiting(row.status)}
      </Text>
      <View style={styles.meta}>
        <View style={styles.metaCell}>
          <Text variant="caption2" color={semantic.textMuted}>
            {wantedLabel}
          </Text>
          <Text variant="footnote">{wantedWhen(row.timing, row.neededAt)}</Text>
        </View>
        <View style={styles.metaCell}>
          <Text variant="caption2" color={semantic.textMuted}>
            {prescriptionMeta}
          </Text>
          <Text variant="footnote">{prescriptionAnswer(row.prescription)}</Text>
        </View>
      </View>
      {row.status === 'pending' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cancelRequest}
          onPress={onCancel}
          style={styles.cancel}
        >
          <Text variant="headline" color={semantic.danger}>
            {cancelRequest}
          </Text>
        </Pressable>
      ) : null}
      {row.status === 'completed' ? (
        <Button
          label={addToCart}
          tone="forest"
          disabled={busy}
          onPress={onAdd}
          style={styles.cart}
        />
      ) : null}
    </View>
  );
}

const useStyles = themedStyles(({ mint, semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    headerCopy: { paddingHorizontal: spacing.lg, gap: spacing.xs },
    content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
    stack: { gap: spacing.sm },
    card: {
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.border,
      padding: spacing.lg,
      gap: spacing.md,
    },
    sentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    check: {
      width: spacing.xxxl,
      height: spacing.xxxl,
      borderRadius: radii.circle,
      backgroundColor: semantic.action,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sentCopy: { flex: 1, gap: spacing.xxs },
    another: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.textAccent,
      paddingHorizontal: spacing.lg,
    },
    identity: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    tile: {
      width: spacing.huge,
      height: spacing.huge,
      borderRadius: radii.md,
      backgroundColor: mint[100],
      alignItems: 'center',
      justifyContent: 'center',
    },
    identityCopy: { flex: 1, gap: spacing.xxs },
    badge: {
      borderRadius: radii.pill,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    track: {
      height: spacing.xs,
      borderRadius: radii.pill,
      backgroundColor: semantic.surfaceSunken,
      overflow: 'hidden',
    },
    trackFill: { height: spacing.xs, borderRadius: radii.pill },
    meta: { flexDirection: 'row', gap: spacing.sm },
    metaCell: {
      flex: 1,
      backgroundColor: semantic.tint,
      borderRadius: radii.lg,
      padding: spacing.md,
      gap: spacing.xxs,
    },
    cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    cart: { width: '100%' },
    note: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.border,
      padding: spacing.lg,
    },
    noteCopy: { flex: 1 },
  }),
);
