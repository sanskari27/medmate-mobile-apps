import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { elevation, radii, semantic, spacing } from '@medmate/theme';

import { Button } from '../button/Button';
import { Icon, type IconName } from '../icon/Icon';
import { Text } from '../text/Text';

const dismissDialog = 'Dismiss dialog';

export type DialogTone = 'default' | 'danger';

export type DialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  tone?: DialogTone;
  icon?: IconName;
};

export function Dialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  tone = 'default',
  icon,
}: DialogProps) {
  if (!visible) return null;

  const danger = tone === 'danger';
  const mark = icon ?? (danger ? 'alert' : undefined);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.scrim} accessibilityViewIsModal>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dismissDialog}
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.card}>
          <View style={styles.heading}>
            {mark ? (
              <View style={[styles.mark, danger ? styles.markDanger : styles.markDefault]}>
                <Icon name={mark} size={22} color={danger ? semantic.danger : semantic.action} />
              </View>
            ) : null}
            <Text variant="title3" style={styles.title}>
              {title}
            </Text>
          </View>
          <Text variant="body" color={semantic.textSecondary} style={styles.message}>
            {message}
          </Text>
          <View style={styles.actions}>
            {danger ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={confirmLabel}
                onPress={onConfirm}
                style={styles.dangerButton}
              >
                <Text variant="button" color={semantic.textOnBrand}>
                  {confirmLabel}
                </Text>
              </Pressable>
            ) : (
              <Button label={confirmLabel} tone="filled" size="large" onPress={onConfirm} />
            )}
            <Button label={cancelLabel} tone="muted" size="large" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: semantic.surface,
    borderRadius: radii.xxl,
    padding: spacing.xxl,
    gap: spacing.md,
    ...elevation.high,
  },
  heading: { alignItems: 'center', gap: spacing.md },
  title: { textAlign: 'center' },
  message: { textAlign: 'justify' },
  mark: {
    width: 44,
    height: 44,
    borderRadius: radii.circle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markDefault: { backgroundColor: semantic.tintStrong },
  markDanger: { backgroundColor: semantic.dangerMuted },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  dangerButton: {
    height: 50,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: semantic.danger,
    paddingHorizontal: spacing.lg,
  },
});
