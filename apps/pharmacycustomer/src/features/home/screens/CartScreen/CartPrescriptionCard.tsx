import { useCallback, useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Icon, Spinner, Text, themedStyles, useTheme, Pressable } from '@medmate/base-components';
import { elevation, radii, spacing } from '@medmate/theme';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../../prescriptions/api/prescription.api';
import type { UploadSummary } from '../../../prescriptions/types/prescription';
import { approvedLabel, sentWhen } from '../../../prescriptions/utils/copy';
import {
  cartPrescription,
  cartRxAttached,
  cartRxAttachmentBody,
  cartRxMethodTitle,
  cartRxNeed,
  cartSelectRx,
  cartSelectRxBody,
  cartSelectRxEmpty,
  cartSelectRxFailed,
  cartUploadRx,
  cartUploadRxBody,
  cartUploadRxPrompt,
  tryAgain,
} from '../../utils/copy';
import { CartSection } from './CartSection';
import { useCartScreenStyles } from './CartScreen.styles';

const dismissDialog = 'Dismiss dialog';
const backLabel = 'Back';

export type CartPrescriptionCardProps = {
  rxCount: number;
  attachedUploadId: string | null;
  statuses: string[];
  busy: boolean;
  onUpload: () => void;
  onSelect: (uploadId: string) => void;
};

type Step = 'method' | 'list';
type ListPhase = 'idle' | 'loading' | 'ready' | 'failed';

export function CartPrescriptionCard({
  rxCount,
  attachedUploadId,
  statuses,
  busy,
  onUpload,
  onSelect,
}: CartPrescriptionCardProps) {
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
  const dialog = useDialogStyles();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const api = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>('method');
  const [approved, setApproved] = useState<UploadSummary[]>([]);
  const [phase, setPhase] = useState<ListPhase>('idle');
  const [error, setError] = useState<string | null>(null);
  const attached = attachedUploadId !== null;
  const attachmentBody = cartRxAttachmentBody(statuses);

  const close = useCallback(() => {
    setOpen(false);
    setStep('method');
    setPhase('idle');
    setError(null);
  }, []);

  const loadApproved = useCallback(() => {
    if (token === null) {
      setApproved([]);
      setPhase('ready');
      return;
    }
    setPhase('loading');
    setError(null);
    void api.list(token).then(
      (rows) => {
        setApproved(rows.filter((row) => row.status === 'approved'));
        setPhase('ready');
      },
      (caught: unknown) => {
        setPhase('failed');
        setError(caught instanceof ApiError ? caught.detail : cartSelectRxFailed);
      },
    );
  }, [api, token]);

  function openDialog() {
    setStep('method');
    setPhase('idle');
    setError(null);
    setOpen(true);
  }

  function chooseUpload() {
    close();
    onUpload();
  }

  function chooseSelect() {
    setStep('list');
    loadApproved();
  }

  return (
    <CartSection title={cartPrescription} icon="image">
      <Text variant="footnote" color={semantic.textMuted}>
        {cartRxNeed(rxCount)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cartUploadRxPrompt}
        accessibilityState={{ selected: attached, disabled: busy }}
        disabled={busy}
        onPress={openDialog}
        style={[styles.choice, attached ? styles.choiceOn : null]}
      >
        <View style={styles.choiceIcon}>
          <Icon name="image" size={22} color={semantic.textBrand} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="cardName">{cartUploadRxPrompt}</Text>
          <Text variant="footnote" color={semantic.textMuted}>
            {attachmentBody}
          </Text>
        </View>
        <Icon name="chev-r" size={16} color={semantic.textMuted} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={dialog.scrim} accessibilityViewIsModal>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={dismissDialog}
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <View style={dialog.card}>
            <View style={dialog.heading}>
              {step === 'list' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={backLabel}
                  onPress={() => setStep('method')}
                  style={dialog.back}
                >
                  <Icon name="chev-l" size={18} color={semantic.textBrand} />
                </Pressable>
              ) : (
                <View style={dialog.backSpacer} />
              )}
              <Text variant="headline" style={dialog.title}>
                {step === 'method' ? cartRxMethodTitle : cartSelectRx}
              </Text>
              <View style={dialog.backSpacer} />
            </View>

            {step === 'method' ? (
              <View style={dialog.options}>
                <MethodChoice
                  label={cartUploadRx}
                  body={cartUploadRxBody}
                  icon="image"
                  onPress={chooseUpload}
                />
                <MethodChoice
                  label={cartSelectRx}
                  body={cartSelectRxBody}
                  icon="badge-check"
                  onPress={chooseSelect}
                />
              </View>
            ) : null}

            {step === 'list' ? (
              <View style={dialog.listWrap}>
                {phase === 'loading' || phase === 'idle' ? (
                  <View style={dialog.status}>
                    <Spinner />
                  </View>
                ) : null}
                {phase === 'failed' ? (
                  <View style={dialog.status}>
                    <Text
                      variant="footnote"
                      color={semantic.danger}
                      style={{ textAlign: 'center' }}
                    >
                      {error}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={tryAgain}
                      onPress={loadApproved}
                    >
                      <Text variant="footnote" color={semantic.textBrand}>
                        {tryAgain}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
                {phase === 'ready' && approved.length === 0 ? (
                  <Text
                    variant="footnote"
                    color={semantic.textMuted}
                    style={{ textAlign: 'center' }}
                  >
                    {cartSelectRxEmpty}
                  </Text>
                ) : null}
                {phase === 'ready' && approved.length > 0 ? (
                  <ScrollView
                    style={dialog.list}
                    contentContainerStyle={dialog.listContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {approved.map((upload) => {
                      const on = attachedUploadId === upload.id;
                      return (
                        <Pressable
                          key={upload.id}
                          accessibilityRole="button"
                          accessibilityLabel={upload.fileName}
                          accessibilityState={{ selected: on }}
                          onPress={() => {
                            onSelect(upload.id);
                            close();
                          }}
                          style={[styles.choice, on ? styles.choiceOn : null]}
                        >
                          <View style={styles.choiceIcon}>
                            <Icon name="badge-check" size={22} color={semantic.textBrand} />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text variant="cardName" numberOfLines={1}>
                              {upload.fileName}
                            </Text>
                            <Text variant="footnote" color={semantic.textMuted}>
                              {on
                                ? cartRxAttached
                                : `${approvedLabel} · ${sentWhen(upload.reviewedAt ?? upload.createdAt)}`}
                            </Text>
                          </View>
                          <Icon
                            name={on ? 'check' : 'chev-r'}
                            size={16}
                            color={semantic.textMuted}
                          />
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </CartSection>
  );
}

function MethodChoice({
  label,
  body,
  icon,
  onPress,
}: {
  label: string;
  body: string;
  icon: 'image' | 'badge-check';
  onPress: () => void;
}) {
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.choice}
    >
      <View style={styles.choiceIcon}>
        <Icon name={icon} size={22} color={semantic.textBrand} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="cardName">{label}</Text>
        <Text variant="footnote" color={semantic.textMuted}>
          {body}
        </Text>
      </View>
      <Icon name="chev-r" size={16} color={semantic.textMuted} />
    </Pressable>
  );
}

const useDialogStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    scrim: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xxl,
      backgroundColor: semantic.scrim,
    },
    card: {
      width: '100%',
      maxWidth: 360,
      maxHeight: '80%',
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      padding: spacing.xxl,
      gap: spacing.lg,
      ...elevation.high,
    },
    heading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    title: { flex: 1, textAlign: 'center' },
    back: {
      width: spacing.xxl,
      height: spacing.xxl,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backSpacer: { width: spacing.xxl, height: spacing.xxl },
    options: { gap: spacing.sm },
    listWrap: { gap: spacing.sm, minHeight: spacing.giant * 2 },
    list: { maxHeight: spacing.giant * 8 },
    listContent: { gap: spacing.sm },
    status: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  }),
);
