import { Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import { SlideToConfirm } from '../../components/SlideToConfirm/SlideToConfirm';
import {
  orderTrackingCameraDenied,
  orderTrackingChecks,
  orderTrackingChecksProgress,
  orderTrackingPhoto,
  orderTrackingPhotoAction,
  orderTrackingPhotoHint,
  orderTrackingPicked,
  orderTrackingProblem,
  orderTrackingRxCarry,
  orderTrackingSeal,
  orderTrackingSealHint,
} from '../../utils/copy';
import { trackingStyles as styles } from './OrderTrackingScreen.styles';
import { takeParcelPhoto } from './parcel-photo';
import { trackingPressStyle } from './press';

export function confirmPickup(base64: string | null, pick: (base64: string) => void): void {
  if (base64 == null || base64.length === 0) return;
  pick(base64);
}

const pickupTotal = 2;

export function PickupChecks({
  busy,
  requiresPrescription,
  onPick,
  onError,
  onProblem,
}: {
  busy: boolean;
  requiresPrescription: boolean;
  onPick: (base64: string) => void;
  onError: (message: string | null) => void;
  onProblem: () => void;
}) {
  const [sealed, setSealed] = useState(false);
  const [uri, setUri] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const done = Number(sealed) + Number(base64 != null);
  const ready = sealed && base64 != null;

  async function photograph(): Promise<void> {
    const shot = await takeParcelPhoto();
    if (shot.kind === 'denied') {
      onError(orderTrackingCameraDenied);
      return;
    }
    if (shot.kind === 'photo') {
      onError(null);
      setUri(shot.uri);
      setBase64(shot.base64);
    }
  }

  return (
    <View style={styles.checks}>
      <View style={styles.card}>
        <View style={styles.checksHead}>
          <View style={styles.checksTitleRow}>
            <Text style={styles.storeName}>{orderTrackingChecks}</Text>
            <Text color={semantic.textMuted} style={styles.checksCount}>
              {orderTrackingChecksProgress(done, pickupTotal)}
            </Text>
          </View>
          <View style={styles.progress}>
            <View style={[styles.progressFill, { width: `${(done / pickupTotal) * 100}%` }]} />
          </View>
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={orderTrackingSeal}
          accessibilityState={{ checked: sealed }}
          onPress={() => setSealed((current) => !current)}
        >
          {(state) => (
            <View style={trackingPressStyle(styles.check, state)}>
              <View style={[styles.badge, sealed ? styles.badgeDone : null]}>
                {sealed ? (
                  <Icon name="check" size={16} color={semantic.textOnBrand} />
                ) : (
                  <Text color={brand.forest} style={styles.badgeLabel}>
                    1
                  </Text>
                )}
              </View>
              <View style={styles.checkCopy}>
                <Text style={styles.checkTitle}>{orderTrackingSeal}</Text>
                <Text color={semantic.textMuted} style={styles.subtitle}>
                  {orderTrackingSealHint}
                </Text>
              </View>
            </View>
          )}
        </Pressable>
        <View style={[styles.check, styles.checkLast]}>
          <View style={[styles.badge, uri ? styles.badgeDone : null]}>
            {uri ? (
              <Image accessible={false} source={{ uri }} style={styles.shot} />
            ) : (
              <Text color={brand.forest} style={styles.badgeLabel}>
                2
              </Text>
            )}
          </View>
          <View style={styles.checkCopy}>
            <Text style={styles.checkTitle}>{orderTrackingPhoto}</Text>
            <Text color={semantic.textMuted} style={styles.subtitle}>
              {orderTrackingPhotoHint}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={orderTrackingPhoto}
            onPress={() => {
              void photograph();
            }}
          >
            {(state) => (
              <View style={trackingPressStyle(styles.photoButton, state)}>
                <Icon name="camera" size={18} color={brand.green700} />
                <Text color={brand.green700} style={styles.actionLabel}>
                  {orderTrackingPhotoAction}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
      {requiresPrescription ? (
        <View style={styles.rxNote}>
          <Icon name="alert" size={18} color={semantic.danger} />
          <View style={styles.rxCopy}>
            <Text color={semantic.textSecondary} style={styles.rxText}>
              {orderTrackingRxCarry}
            </Text>
          </View>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={orderTrackingProblem}
        onPress={onProblem}
      >
        {(state) => (
          <View style={trackingPressStyle(styles.problem, state)}>
            <Icon name="alert" size={20} color={semantic.text} />
            <View style={styles.problemCopy}>
              <Text style={styles.checkTitle}>{orderTrackingProblem}</Text>
            </View>
            <Icon name="chev-r" size={18} color={semantic.textMuted} />
          </View>
        )}
      </Pressable>
      <SlideToConfirm
        label={orderTrackingPicked}
        busy={busy}
        enabled={ready}
        onConfirm={() => confirmPickup(base64, onPick)}
      />
    </View>
  );
}
