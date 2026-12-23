import {
  Button,
  Icon,
  Spinner,
  Text,
  type IconName,
  themedStyles,
  useTheme,
  Pressable,
} from '@medmate/base-components';
import { brand, hairline, radii, spacing, type Theme } from '@medmate/theme';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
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
import type { UploadDetail, UploadLine, UploadStatus } from '../../types/prescription';
import {
  addToCart,
  approvedLabel,
  backLabel,
  coveredLabel,
  dispenseNote,
  headlineAccent,
  lineTitle,
  medicinesCovered,
  medicinesPending,
  viewFile,
  prescriptionLead,
  prescriptionsFailed,
  prescriptionsLoading,
  prescriptionsNav,
  reviewNotice,
  sentLabel,
  sentWhen,
  shareNote,
  sourceLabel,
  statusLabel,
  tryAgain,
  uploadReference,
  uploadedByYou,
  validityNote,
  writtenByDoctor,
  yourUpload,
} from '../../utils/copy';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

const statusIcons: Record<UploadStatus, IconName> = {
  pending: 'clock',
  approved: 'check',
  rejected: 'x',
};

export function PrescriptionDetailScreen() {
  const styles = useStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'PrescriptionDetail'>>();
  const insets = useSafeAreaInsets();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const api = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [detail, setDetail] = useState<UploadDetail | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (token === null) {
      setPhase('failed');
      setError('Sign in to continue');
      return;
    }
    void attempt; // retry changes this so the focused screen loads again
    let active = true;
    setPhase('loading');
    void api.read(token, route.params.uploadId).then(
      (upload) => {
        if (!active) return;
        setDetail(upload);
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
  }, [api, attempt, route.params.uploadId, token]);

  useFocusEffect(load);

  async function cart() {
    setBusy(true);
    setError(null);
    try {
      await api.addToCart(token as string, detail!.id);
      navigation.navigate('Cart', undefined, { pop: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : 'Medicines could not be added');
    } finally {
      setBusy(false);
    }
  }

  const verified = phase === 'ready' && detail?.status === 'approved';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title={prescriptionsNav}
        backLabel={backLabel}
        onBack={() => navigation.goBack()}
      >
        {phase === 'ready' && detail ? (
          <View style={styles.hero}>
            <Text variant="eyebrow" color={brand.gold}>
              {uploadedByYou}
            </Text>
            <Text variant="title1" color={semantic.textOnBrand}>
              {prescriptionLead}{' '}
              <Text variant="title1" color={brand.gold}>
                {headlineAccent(detail.status)}
              </Text>
            </Text>
          </View>
        ) : null}
      </ScreenHeader>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: insets.bottom + (verified ? spacing.giant + spacing.xl : spacing.xl),
        }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sheet}>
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
          {phase === 'ready' && detail ? (
            <PrescriptionCard
              detail={detail}
              busy={busy}
              onOpen={() =>
                navigation.navigate('PrescriptionFile', {
                  uploadId: detail.id,
                  fileName: detail.fileName,
                  contentType: detail.contentType,
                })
              }
              onProduct={(productId) => navigation.navigate('Product', { productId })}
            />
          ) : null}
          {error && phase === 'ready' ? (
            <Text variant="footnote" color={semantic.danger}>
              {error}
            </Text>
          ) : null}
          {phase === 'ready' && detail ? (
            <>
              <View style={styles.validity}>
                <Icon name="info" size={16} color={semantic.textMuted} />
                <Text variant="footnote" color={semantic.textSecondary} style={styles.copy}>
                  {validityNote}
                </Text>
              </View>
              <View style={styles.note}>
                <Icon name="shield" size={16} color={semantic.textAccent} />
                <Text variant="footnote" color={semantic.textSecondary} style={styles.copy}>
                  {detail.status === 'approved' ? dispenseNote : shareNote}
                </Text>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
      {verified ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}>
          <Button
            label={addToCart}
            tone="forest"
            size="large"
            chevron
            disabled={busy}
            onPress={() => void cart()}
            style={styles.cart}
          />
        </View>
      ) : null}
    </View>
  );
}

function PrescriptionCard({
  detail,
  busy,
  onOpen,
  onProduct,
}: {
  detail: UploadDetail;
  busy: boolean;
  onOpen: () => void;
  onProduct: (productId: string) => void;
}) {
  const styles = useStyles();
  const { semantic } = useTheme();
  const tone = noticeTone(useTheme(), detail.status);
  const reviewedAt = detail.status === 'approved' ? detail.reviewedAt : null;
  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <View style={styles.rxTile}>
          <Text variant="title3" color={brand.gold}>
            Rx
          </Text>
        </View>
        <View style={styles.copy}>
          <Text variant="eyebrow" color={semantic.textAccent}>
            {uploadedByYou}
          </Text>
          <Text variant="title3">{uploadReference(detail.id)}</Text>
        </View>
        <View style={styles.status}>
          <Icon name={statusIcons[detail.status]} size={16} color={tone.ink} />
          <Text variant="footnoteEmphasized" color={tone.ink}>
            {statusLabel(detail.status)}
          </Text>
        </View>
      </View>
      <View style={styles.rule} />
      <View style={styles.meta}>
        <MetaCell label={sourceLabel} value={yourUpload} />
        <MetaCell
          label={reviewedAt ? approvedLabel : sentLabel}
          value={sentWhen(reviewedAt ?? detail.createdAt)}
        />
      </View>
      {detail.status === 'approved' ? null : (
        <View style={[styles.notice, { backgroundColor: tone.fill }]}>
          <Icon name="info" size={16} color={tone.ink} />
          <Text variant="footnote" color={tone.ink} style={styles.copy}>
            {reviewNotice(detail.status, detail.rejectionReason)}
          </Text>
        </View>
      )}
      <Text variant="eyebrow" color={semantic.textMuted}>
        {detail.lines.length === 0 ? medicinesCovered : coveredLabel(detail.lines.length)}
      </Text>
      {detail.lines.length === 0 ? (
        <Text variant="footnote" color={semantic.textSecondary}>
          {medicinesPending}
        </Text>
      ) : (
        detail.lines.map((line, index) => (
          <MedicineLine
            key={line.productId}
            line={line}
            index={index}
            onOpen={() => onProduct(line.productId)}
          />
        ))
      )}
      <View style={styles.rule} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={viewFile}
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={onOpen}
        style={styles.fileRow}
      >
        <View style={styles.fileTile}>
          <Icon name="image" size={18} color={semantic.textSecondary} />
        </View>
        <Text variant="subheadlineEmphasized" style={styles.copy}>
          {viewFile}
        </Text>
        <Icon name="chev-r" size={18} color={semantic.textFaint} />
      </Pressable>
    </View>
  );
}

function MedicineLine({
  line,
  index,
  onOpen,
}: {
  line: UploadLine;
  index: number;
  onOpen: () => void;
}) {
  const styles = useStyles();
  const { semantic } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={lineTitle(line.name, line.qty)}
      onPress={onOpen}
      style={styles.line}
    >
      <View style={styles.index}>
        <Text variant="captionStrong" color={semantic.textOnBrand}>
          {index + 1}
        </Text>
      </View>
      <View style={styles.thumb}>
        <Icon name="pill" size={18} color={semantic.textAccent} />
      </View>
      <View style={styles.copy}>
        <View style={styles.nameRow}>
          <Text variant="subheadlineEmphasized" style={styles.lineName}>
            {lineTitle(line.name, line.qty)}
          </Text>
          <View style={styles.rxChip}>
            <Text variant="tag" color={semantic.danger}>
              Rx
            </Text>
          </View>
        </View>
        <Text variant="footnote" color={semantic.textMuted}>
          {writtenByDoctor}
        </Text>
      </View>
    </Pressable>
  );
}

function noticeTone(
  { gold, semantic }: Theme,
  status: UploadStatus,
): { fill: string; ink: string } {
  if (status === 'approved') return { fill: semantic.tint, ink: semantic.textAccent };
  if (status === 'rejected') return { fill: semantic.dangerMuted, ink: semantic.danger };
  return { fill: gold[50], ink: semantic.savings };
}

function MetaCell({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.metaCell}>
      <Text variant="caption1" color={semantic.textMuted}>
        {label}
      </Text>
      <Text variant="footnoteEmphasized">{value}</Text>
    </View>
  );
}

const useStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    scroll: { flex: 1 },
    hero: { paddingHorizontal: spacing.lg, gap: spacing.xs },
    sheet: {
      padding: spacing.lg,
      gap: spacing.lg,
    },
    stack: { gap: spacing.md },
    card: {
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.border,
      padding: spacing.lg,
      gap: spacing.md,
    },
    identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    rxTile: {
      width: spacing.giant,
      height: spacing.giant,
      borderRadius: radii.card,
      backgroundColor: semantic.anchor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    status: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    rule: { height: hairline, backgroundColor: semantic.border },
    meta: { flexDirection: 'row', gap: spacing.sm },
    metaCell: {
      flex: 1,
      backgroundColor: semantic.tint,
      borderRadius: radii.lg,
      padding: spacing.md,
      gap: spacing.xxs,
    },
    notice: {
      flexDirection: 'row',
      gap: spacing.sm,
      borderRadius: radii.lg,
      padding: spacing.md,
    },
    line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    index: {
      width: spacing.xxl,
      height: spacing.xxl,
      borderRadius: radii.pill,
      backgroundColor: semantic.anchor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    thumb: {
      width: spacing.huge,
      height: spacing.huge,
      borderRadius: radii.md,
      backgroundColor: semantic.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    nameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
    lineName: { flexShrink: 1 },
    rxChip: {
      backgroundColor: semantic.dangerMuted,
      borderRadius: radii.xs,
      paddingHorizontal: spacing.xs,
      paddingVertical: spacing.xxs,
    },
    fileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    fileTile: {
      width: spacing.xxxl,
      height: spacing.xxxl,
      borderRadius: radii.sm,
      backgroundColor: semantic.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    validity: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: hairline,
      borderColor: semantic.border,
      padding: spacing.md,
    },
    note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    copy: { flex: 1 },
    footer: {
      backgroundColor: semantic.surface,
      borderTopWidth: hairline,
      borderTopColor: semantic.border,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    cart: { width: '100%' },
  }),
);
