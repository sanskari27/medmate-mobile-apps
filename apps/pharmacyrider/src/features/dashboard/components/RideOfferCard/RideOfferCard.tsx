import { Text } from '@medmate/base-components';
import { brand, elevation, radii, semantic, spacing } from '@medmate/theme';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { configuredApiBaseUrl } from '../../../../config/env';
import { errorDetail } from '../../../../services/api/problem';
import { createRideOfferApi, type RideOfferApi } from '../../../../services/ride-offer/api';
import {
  currentRideOffer,
  passRideOffer,
  publishRideOffer,
  subscribeRideOffer,
} from '../../../../services/ride-offer/state';
import { offerDistance, rideOfferApprove, rideOfferDeny, rideOfferTitle } from '../../utils/copy';

export function RideOfferCard({ token, offers }: { token: string; offers?: RideOfferApi }) {
  const api = useMemo(() => offers ?? createRideOfferApi(configuredApiBaseUrl()), [offers]);
  const [offer, setOffer] = useState(currentRideOffer);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeRideOffer(() => setOffer(currentRideOffer())), []);

  if (!offer) return null;
  const shown = offer;

  async function answer(kind: 'approve' | 'deny'): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      if (kind === 'approve') {
        await api.approve(token, shown.orderId);
        passRideOffer(shown.orderId);
        return;
      }
      const next = await api.deny(token, shown.orderId);
      passRideOffer(shown.orderId);
      publishRideOffer(next.offer);
    } catch (caught) {
      setError(errorDetail(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{rideOfferTitle}</Text>
      <Text variant="footnote" color={semantic.textSecondary}>
        {offerDistance(shown.distanceMeters, shown.durationSeconds)}
      </Text>
      {error ? (
        <Text variant="footnote" color={semantic.danger}>
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rideOfferDeny}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={() => {
            void answer('deny');
          }}
          style={styles.deny}
        >
          <Text style={styles.denyLabel}>{rideOfferDeny}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rideOfferApprove}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={() => {
            void answer('approve');
          }}
          style={styles.approve}
        >
          <Text color={semantic.textOnBrand} style={styles.approveLabel}>
            {rideOfferApprove}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...elevation.medium,
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: semantic.surface,
  },
  title: { fontSize: 18, lineHeight: 23 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  deny: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: brand.green,
  },
  denyLabel: { color: brand.green },
  approve: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
    backgroundColor: brand.forest,
  },
  approveLabel: { color: semantic.textOnBrand },
});
