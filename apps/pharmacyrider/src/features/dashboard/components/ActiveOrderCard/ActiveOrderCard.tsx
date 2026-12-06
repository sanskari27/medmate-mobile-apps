import { Icon, Text } from '@medmate/base-components';
import {
  brand,
  elevation,
  fontFamily,
  gold,
  hairline,
  mint,
  radii,
  semantic,
  spacing,
} from '@medmate/theme';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { ActiveRide, ActiveRideStatus } from '../../api/orders.api';
import {
  activeOrderPharmacy,
  activeOrderStatus,
  activeOrderTitle,
  rideOfferDrop,
} from '../../utils/copy';

export type ActiveOrderCardProps = {
  ride: ActiveRide;
  onPress: (orderId: string) => void;
};

type RouteTone = {
  banner: string;
  live: string;
  pickup: string;
  pickupIcon: string;
  drop: string;
  dropIcon: string;
};

const assignedTone: RouteTone = {
  banner: gold[50],
  live: brand.gold,
  pickup: brand.gold,
  pickupIcon: semantic.textOnGold,
  drop: semantic.surfaceSunken,
  dropIcon: semantic.textMuted,
};

const underwayTone: RouteTone = {
  banner: mint[100],
  live: brand.green,
  pickup: semantic.surfaceSunken,
  pickupIcon: semantic.textMuted,
  drop: brand.forest,
  dropIcon: semantic.textOnBrand,
};

export function activeOrderStyle(state: { pressed: boolean }): StyleProp<ViewStyle> {
  return [styles.card, { opacity: state.pressed ? 0.72 : 1 }];
}

export function activeOrderLabel(pharmacy: string): string {
  return `Active order, ${pharmacy}`;
}

function routeTone(status: ActiveRideStatus): RouteTone {
  if (status === 'RIDER_ON_THE_WAY' || status === 'RIDER_ARRIVED_CUSTOMER') return underwayTone;
  return assignedTone;
}

export function ActiveOrderCard({ ride, onPress }: ActiveOrderCardProps) {
  const pharmacy = ride.pharmacyName || activeOrderPharmacy;
  const tone = routeTone(ride.status);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={activeOrderLabel(pharmacy)}
      onPress={() => onPress(ride.orderId)}
      style={activeOrderStyle}
    >
      <View style={styles.face}>
        <View style={[styles.banner, { backgroundColor: tone.banner }]}>
          <View style={styles.pulse}>
            <View style={[styles.halo, { backgroundColor: tone.live }]} />
            <View style={[styles.live, { backgroundColor: tone.live }]} />
          </View>
          <View style={styles.bannerCopy}>
            <Text style={styles.eyebrow}>{activeOrderTitle}</Text>
            <Text numberOfLines={1} style={styles.status}>
              {activeOrderStatus(ride.status)}
            </Text>
          </View>
        </View>
        <View style={styles.route}>
          <View style={styles.stops}>
            <View style={styles.stop}>
              <StopMark backgroundColor={tone.pickup} color={tone.pickupIcon} name="store" />
              <Text numberOfLines={1} style={styles.place}>
                {pharmacy}
              </Text>
            </View>
            {ride.dropArea ? (
              <>
                <View style={styles.stemRow}>
                  <View style={styles.stem} />
                </View>
                <View style={styles.stop}>
                  <StopMark backgroundColor={tone.drop} color={tone.dropIcon} name="home" />
                  <Text numberOfLines={1} style={styles.drop}>
                    {rideOfferDrop(ride.dropArea)}
                  </Text>
                </View>
              </>
            ) : null}
          </View>
          <Icon name="chev-r" size={18} color={semantic.textMuted} />
        </View>
      </View>
    </Pressable>
  );
}

function StopMark({
  backgroundColor,
  color,
  name,
}: {
  backgroundColor: string;
  color: string;
  name: 'store' | 'home';
}) {
  return (
    <View style={[styles.mark, { backgroundColor }]}>
      <Icon name={name} size={16} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...elevation.medium,
    borderRadius: radii.xl,
  },
  face: {
    overflow: 'hidden',
    borderRadius: radii.xl,
    backgroundColor: semantic.surface,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: hairline,
    borderBottomColor: semantic.border,
  },
  pulse: {
    width: spacing.lg,
    height: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: spacing.lg,
    height: spacing.lg,
    borderRadius: radii.circle,
    opacity: 0.28,
  },
  live: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.circle,
  },
  bannerCopy: { flex: 1, gap: spacing.xxs },
  eyebrow: {
    color: semantic.textMuted,
    fontFamily: fontFamily['700'],
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  status: {
    color: semantic.text,
    fontFamily: fontFamily['700'],
    fontSize: 16,
    lineHeight: 21,
  },
  route: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  stops: { flex: 1 },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  mark: {
    width: spacing.xxxl,
    height: spacing.xxxl,
    borderRadius: radii.circle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stemRow: {
    width: spacing.xxxl,
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  stem: {
    width: spacing.xxs,
    height: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: semantic.borderStrong,
  },
  place: {
    flex: 1,
    color: semantic.text,
    fontFamily: fontFamily['600'],
    fontSize: 17,
    lineHeight: 22,
  },
  drop: {
    flex: 1,
    color: semantic.textSecondary,
    fontFamily: fontFamily['500'],
    fontSize: 15,
    lineHeight: 20,
  },
});
