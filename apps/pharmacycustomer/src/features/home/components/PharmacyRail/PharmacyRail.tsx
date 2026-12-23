import { Pressable, ScrollView, View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, gold, semantic } from '@medmate/theme';

import { pharmacyInitials, pharmacyTitle, type NearbyPharmacy } from '../../types/home';
import {
  deliveryFeeLabel,
  deliveryTimeLabel,
  distanceLabel,
  fastestLabel,
  hoursLabel,
  pharmaciesAccent,
  pharmaciesEmpty,
  pharmaciesLead,
  pharmacyFallback,
  seeAllPharmacies,
} from '../../utils/copy';
import { pharmacyRailStyles as styles } from './PharmacyRail.styles';

export type PharmacyRailProps = {
  pharmacies: NearbyPharmacy[];
  onSeeAll: () => void;
  onOpen: (pharmacyId: string) => void;
};

export function PharmacyRail({ pharmacies, onSeeAll, onOpen }: PharmacyRailProps) {
  const online = pharmacies
    .filter((pharmacy) => pharmacy.acceptOnlineOrders)
    .slice()
    .sort((left, right) => left.distanceKm - right.distanceKm);
  const fastestId =
    online.length > 1 ? online.find((pharmacy) => !pharmacy.closed)?.pharmacyId : undefined;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text variant="sectionTitle" style={styles.title}>
          {pharmaciesLead}{' '}
          <Text variant="sectionTitle" color={semantic.action}>
            {pharmaciesAccent}
          </Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={seeAllPharmacies}
          onPress={onSeeAll}
          style={styles.seeAll}
        >
          <Text variant="captionStrong" color={semantic.action}>
            {seeAllPharmacies}
          </Text>
          <Icon name="chev-r" size={14} color={semantic.action} />
        </Pressable>
      </View>
      {online.length === 0 ? (
        <Text variant="body" color={semantic.textMuted} style={styles.empty}>
          {pharmaciesEmpty}
        </Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {online.map((pharmacy) => {
            const title = pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
            return (
              <Pressable
                key={pharmacy.pharmacyId}
                accessibilityRole="button"
                accessibilityLabel={title}
                onPress={() => onOpen(pharmacy.pharmacyId)}
                style={styles.card}
              >
                <View style={styles.identity}>
                  <View style={styles.avatar}>
                    <Text variant="captionStrong" color={brand.forest}>
                      {pharmacyInitials(title)}
                    </Text>
                  </View>
                  <View style={styles.identityText}>
                    <View style={styles.nameRow}>
                      <Text variant="cardName" numberOfLines={1} style={styles.name}>
                        {title}
                      </Text>
                      <Icon name="shield" size={14} color={semantic.action} />
                    </View>
                    <Text variant="resultSub" color={semantic.textMuted} numberOfLines={1}>
                      {placeDistance(pharmacy)}
                    </Text>
                  </View>
                </View>
                <View style={styles.meta}>
                  <View style={styles.chip}>
                    <Text
                      variant="captionStrong"
                      color={pharmacy.closed ? semantic.textMuted : brand.green700}
                    >
                      {pharmacy.closed
                        ? hoursLabel(true, null, pharmacy.opensAt)
                        : deliveryTimeLabel(pharmacy.distanceKm)}
                    </Text>
                  </View>
                  {pharmacy.pharmacyId === fastestId ? (
                    <Text variant="resultSub" color={semantic.textMuted}>
                      {`· ${fastestLabel}`}
                    </Text>
                  ) : null}
                </View>
                {pharmacy.deliveryCharge === null ? null : (
                  <>
                    <View style={styles.divider} />
                    <View style={styles.fee}>
                      <Icon name="tag" size={14} color={gold.ink} />
                      <Text variant="resultSub" color={gold.ink}>
                        {deliveryFeeLabel(pharmacy.deliveryCharge.amount)}
                      </Text>
                    </View>
                  </>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

function placeDistance(pharmacy: NearbyPharmacy): string {
  const place = pharmacy.address || pharmacy.city || '';
  const distance = distanceLabel(pharmacy.distanceKm);
  if (place.length === 0) return distance;
  return `${place} · ${distance}`;
}
