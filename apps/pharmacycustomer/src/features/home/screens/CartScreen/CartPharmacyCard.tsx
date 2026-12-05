import { Icon, Text } from '@medmate/base-components';
import { brand, gold, semantic } from '@medmate/theme';
import { Pressable, View } from 'react-native';

import type { CartStack } from '../../types/cart-detail';
import {
  money,
  stackDelivery,
  stackDistance,
  stackInitials,
  stackTitle,
} from '../../utils/cart-detail';
import {
  arrivalLabel,
  cartAllInStock,
  cartBestChoice,
  cartLowestPrice,
  cartNoDeliveryFee,
  deliveryFeeLabel,
  distanceLabel,
} from '../../utils/copy';
import { cartScreenStyles as styles } from './CartScreen.styles';

export type CartPharmacyCardProps = {
  stack: CartStack;
  lowest: boolean;
  disabled: boolean;
  onSelect: () => void;
};

export function CartPharmacyCard({ stack, lowest, disabled, onSelect }: CartPharmacyCardProps) {
  const distance = stackDistance(stack);
  const delivery = stackDelivery(stack);
  const meta = [
    distance === null ? null : arrivalLabel(distance),
    distance === null ? null : distanceLabel(distance),
    delivery === 0 ? cartNoDeliveryFee : deliveryFeeLabel(delivery.toFixed(2)),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: stack.selected, disabled }}
      accessibilityLabel={stackTitle(stack)}
      disabled={disabled}
      onPress={onSelect}
      style={[styles.stackCard, stack.selected ? styles.stackSelected : null]}
    >
      <View style={styles.stackHead}>
        <View style={styles.initials}>
          <Text variant="footnote" color={gold[300]}>
            {stackInitials(stack)}
          </Text>
        </View>
        <View style={styles.stackCopy}>
          {lowest ? (
            <View style={styles.badge}>
              <Text variant="caption2">{stack.rank === 1 ? cartLowestPrice : cartBestChoice}</Text>
            </View>
          ) : null}
          <View style={styles.stackNames}>
            {stack.pharmacies.map((pharmacy) => (
              <View
                key={pharmacy.pharmacyId}
                style={[styles.stackNamePill, stack.selected ? styles.stackNamePillOn : null]}
              >
                <Text variant="footnote" numberOfLines={2}>
                  {pharmacy.name}
                </Text>
              </View>
            ))}
          </View>
          <Text
            variant="caption1"
            color={semantic.textMuted}
            numberOfLines={2}
            style={styles.stackMeta}
          >
            {meta}
          </Text>
        </View>
        {stack.selected ? (
          <View style={styles.stackCheck}>
            <Icon name="check" size={10} color={semantic.textOnBrand} />
          </View>
        ) : (
          <View style={styles.stackCheckIdle} />
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={styles.stock}>
          <Icon name="check" size={10} color={brand.forest} />
          <Text variant="caption1" color={brand.forest}>
            {cartAllInStock}
          </Text>
        </View>
        <Text variant="callout">{money(stack.estimatedTotal)}</Text>
      </View>
    </Pressable>
  );
}
