import type { IconName } from '@medmate/base-components';
import {
  Button,
  Icon,
  Spinner,
  Text,
  themedStyles,
  useTheme,
  Pressable,
} from '@medmate/base-components';
import { hairline, mint, radii, spacing, type Theme } from '@medmate/theme';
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
import { createPrescriptionApi } from '../../api/prescription.api';
import type { UploadStatus, UploadSummary } from '../../types/prescription';
import {
  backLabel,
  howSteps,
  howTitle,
  latestUploadStatus,
  listLead,
  listMedicines,
  medicinesCovered,
  openFile,
  prescriptionsEmpty,
  prescriptionsFailed,
  prescriptionsLoading,
  prescriptionsNav,
  prescriptionsTitle,
  reviewNotice,
  sentLabel,
  sentWhen,
  shareNote,
  sourceLabel,
  statusLabel,
  tryAgain,
  uploadAnother,
  uploadAnotherHint,
  uploadReference,
  uploadedByYou,
  validLines,
  validTitle,
  viewStatus,
  yourUpload,
} from '../../utils/copy';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

const howIcons = ['rx-doc', 'shield', 'scooter'] as const satisfies readonly IconName[];
const validIcons = ['user', 'id', 'clock', 'pill', 'edit'] as const satisfies readonly IconName[];
const statusIcons: Record<UploadStatus, IconName> = {
  pending: 'clock',
  approved: 'check',
  rejected: 'x',
};
const noticeTones = ({
  gold,
  semantic,
}: Theme): Record<UploadStatus, { fill: string; ink: string }> => ({
  pending: { fill: gold[50], ink: semantic.savings },
  approved: { fill: semantic.tint, ink: semantic.textAccent },
  rejected: { fill: semantic.dangerMuted, ink: semantic.danger },
});

export function PrescriptionsScreen() {
  const styles = useStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const api = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [rows, setRows] = useState<UploadSummary[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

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
      (uploads) => {
        if (!active) return;
        setRows(uploads);
        setPhase('ready');
      },
      (caught: unknown) => {
        if (!active) return;
        setPhase('failed');
        setError(caught instanceof ApiError ? caught.detail : prescriptionsFailed);
      },
    );
    return () => {
      active = false;
    };
  }, [api, attempt, token]);

  useFocusEffect(load);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title={prescriptionsNav}
        backLabel={backLabel}
        onBack={() => navigation.goBack()}
      >
        <View style={styles.headerCopy}>
          <Text variant="title1" color={semantic.textOnBrand}>
            {prescriptionsTitle}
          </Text>
          {phase === 'ready' ? (
            <Text variant="footnote" color={mint[200]}>
              {listLead(rows.length, latestUploadStatus(rows))}
            </Text>
          ) : null}
        </View>
      </ScreenHeader>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={uploadAnother}
          onPress={() => navigation.navigate('UploadPrescription')}
          style={styles.upload}
        >
          <Icon name="rx-up" size={22} color={semantic.textOnBrand} />
          <View style={styles.uploadCopy}>
            <Text variant="headline" color={semantic.textOnBrand}>
              {uploadAnother}
            </Text>
            <Text variant="footnote" color={mint[200]}>
              {uploadAnotherHint}
            </Text>
          </View>
          <Icon name="chev-r" size={20} color={semantic.textOnBrand} />
        </Pressable>
        {phase === 'loading' ? <Spinner label={prescriptionsLoading} /> : null}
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
        {phase === 'ready' && rows.length === 0 ? (
          <Text variant="body">{prescriptionsEmpty}</Text>
        ) : null}
        {phase === 'ready'
          ? rows.map((row) => (
              <PrescriptionCard
                key={row.id}
                row={row}
                onOpen={() => navigation.navigate('PrescriptionDetail', { uploadId: row.id })}
              />
            ))
          : null}
        <View style={styles.card}>
          <Text variant="title3">{howTitle}</Text>
          {howSteps.map((step, index) => (
            <View key={step.title} style={styles.step}>
              <View style={styles.tile}>
                <Icon name={howIcons[index]} size={18} color={semantic.textAccent} />
              </View>
              <View style={styles.stepCopy}>
                <Text variant="subheadlineEmphasized">{step.title}</Text>
                <Text variant="footnote" color={semantic.textSecondary}>
                  {step.body}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.card}>
          <Text variant="title3">{validTitle}</Text>
          {validLines.map((line, index) => (
            <View key={line} style={styles.step}>
              <Icon name={validIcons[index]} size={18} color={semantic.textAccent} />
              <Text variant="footnote" style={styles.stepCopy}>
                {line}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.note}>
          <Icon name="info" size={16} color={semantic.textMuted} />
          <Text variant="footnote" color={semantic.textMuted} style={styles.stepCopy}>
            {shareNote}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function PrescriptionCard({ row, onOpen }: { row: UploadSummary; onOpen: () => void }) {
  const styles = useStyles();
  const { semantic } = useTheme();
  const tone = noticeTones(useTheme())[row.status];
  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <View style={styles.tile}>
          <Icon name="rx-doc" size={18} color={semantic.textAccent} />
        </View>
        <Text variant="eyebrow" color={semantic.textMuted}>
          {uploadedByYou}
        </Text>
      </View>
      <View style={styles.titleRow}>
        <Text variant="title3" style={styles.reference}>
          {uploadReference(row.id)}
        </Text>
        <View style={[styles.pill, { backgroundColor: tone.fill }]}>
          <Icon name={statusIcons[row.status]} size={12} color={tone.ink} />
          <Text variant="captionStrong" color={tone.ink}>
            {statusLabel(row.status)}
          </Text>
        </View>
      </View>
      <Text variant="footnote" color={semantic.textMuted}>
        {row.fileName}
      </Text>
      <View style={[styles.notice, { backgroundColor: tone.fill }]}>
        <Icon name="info" size={16} color={tone.ink} />
        <Text variant="footnote" color={tone.ink} style={styles.stepCopy}>
          {reviewNotice(row.status, null)}
        </Text>
      </View>
      <View style={styles.meta}>
        <View style={styles.metaCell}>
          <Text variant="caption2" color={semantic.textMuted}>
            {sourceLabel}
          </Text>
          <Text variant="footnote">{yourUpload}</Text>
        </View>
        <View style={styles.metaCell}>
          <Text variant="caption2" color={semantic.textMuted}>
            {sentLabel}
          </Text>
          <Text variant="footnote">{sentWhen(row.createdAt)}</Text>
        </View>
      </View>
      <Text variant="eyebrow" color={semantic.textMuted}>
        {medicinesCovered}
      </Text>
      <Text variant="footnote" color={semantic.textSecondary}>
        {listMedicines(row.status)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openFile}
        onPress={onOpen}
        style={styles.fileRow}
      >
        <Icon name="rx-doc" size={18} color={semantic.textSecondary} />
        <Text variant="subheadlineEmphasized" style={styles.stepCopy}>
          {openFile}
        </Text>
        <Icon name="chev-r" size={18} color={semantic.textFaint} />
      </Pressable>
      <Button label={viewStatus} tone="filled" size="large" onPress={onOpen} />
    </View>
  );
}

const useStyles = themedStyles(({ mint, semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    headerCopy: { paddingHorizontal: spacing.lg, gap: spacing.xs },
    content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
    stack: { gap: spacing.sm },
    card: {
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.border,
      padding: spacing.lg,
      gap: spacing.md,
    },
    identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    tile: {
      width: spacing.huge,
      height: spacing.huge,
      borderRadius: radii.md,
      backgroundColor: mint[100],
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    reference: { flex: 1 },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    notice: {
      flexDirection: 'row',
      gap: spacing.sm,
      borderRadius: radii.lg,
      padding: spacing.md,
    },
    meta: { flexDirection: 'row', gap: spacing.sm },
    metaCell: {
      flex: 1,
      backgroundColor: semantic.surfaceMuted,
      borderRadius: radii.lg,
      padding: spacing.md,
      gap: spacing.xxs,
    },
    fileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: semantic.border,
      borderRadius: radii.lg,
      padding: spacing.md,
    },
    upload: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: semantic.anchor,
      borderRadius: radii.xl,
      padding: spacing.lg,
    },
    uploadCopy: { flex: 1, gap: spacing.xxs },
    step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    stepCopy: { flex: 1 },
    note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  }),
);
