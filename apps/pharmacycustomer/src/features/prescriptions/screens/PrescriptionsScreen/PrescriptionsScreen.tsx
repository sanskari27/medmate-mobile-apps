import type { IconName } from '@medmate/base-components';
import { Button, Icon, Spinner, Text } from '@medmate/base-components';
import { brand, gold, mint, radii, semantic, spacing } from '@medmate/theme';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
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
const noticeTones: Record<UploadStatus, { fill: string; ink: string }> = {
  pending: { fill: gold[50], ink: gold.ink },
  approved: { fill: mint[50], ink: brand.green },
  rejected: { fill: semantic.dangerMuted, ink: semantic.danger },
};

export function PrescriptionsScreen() {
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
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.nav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            onPress={() => navigation.goBack()}
            style={styles.back}
          >
            <Icon name="arrow-left" size={22} color={semantic.textOnBrand} />
          </Pressable>
          <Text variant="headline" color={semantic.textOnBrand} style={styles.navTitle}>
            {prescriptionsNav}
          </Text>
        </View>
        <Text variant="title1" color={semantic.textOnBrand}>
          {prescriptionsTitle}
        </Text>
        {phase === 'ready' ? (
          <Text variant="footnote" color={mint[200]}>
            {listLead(rows.length, latestUploadStatus(rows))}
          </Text>
        ) : null}
      </View>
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
                <Icon name={howIcons[index]} size={18} color={brand.green} />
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
              <Icon name={validIcons[index]} size={18} color={brand.green} />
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
  const tone = noticeTones[row.status];
  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <View style={styles.tile}>
          <Icon name="rx-doc" size={18} color={brand.green} />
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: semantic.page },
  header: {
    backgroundColor: brand.forest,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.xs,
  },
  nav: { minHeight: 44, justifyContent: 'center' },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    alignSelf: 'flex-start',
    zIndex: 1,
  },
  navTitle: {
    position: 'absolute',
    left: spacing.huge,
    right: spacing.huge,
    textAlign: 'center',
    lineHeight: 44,
  },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  stack: { gap: spacing.sm },
  card: {
    backgroundColor: semantic.surface,
    borderRadius: radii.xl,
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
    backgroundColor: brand.forest,
    borderRadius: radii.xl,
    padding: spacing.lg,
  },
  uploadCopy: { flex: 1, gap: spacing.xxs },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  stepCopy: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
});
