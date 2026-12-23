import { Icon, Text, useTheme } from '@medmate/base-components';
import { brand } from '@medmate/theme';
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
import { useCartScreenStyles } from './CartScreen.styles';

export type CartPharmacyCardProps = {
  stack: CartStack;
  lowest: boolean;
  disabled: boolean;
  onSelect: () => void;
};

export function CartPharmacyCard({ stack, lowest, disabled, onSelect }: CartPharmacyCardProps) {
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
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
          <Text variant="headline" color={brand.gold}>
            {stackInitials(stack)}
          </Text>
        </View>
        <View style={styles.stackCopy}>
          {lowest ? (
            <View style={styles.badge}>
              <Text variant="tag" color={brand.forest}>
                {stack.rank === 1 ? cartLowestPrice : cartBestChoice}
              </Text>
            </View>
          ) : null}
          <View style={styles.stackNames}>
            {stack.pharmacies.map((pharmacy) => (
              <Text key={pharmacy.pharmacyId} variant="cardName" numberOfLines={2}>
                {pharmacy.name}
              </Text>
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
            <Icon name="check" size={12} color={semantic.textOnBrand} />
          </View>
        ) : (
          <View style={styles.stackCheckIdle} />
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={styles.stock}>
          <Icon name="check" size={12} color={semantic.textAccentStrong} />
          <Text variant="caption1" color={semantic.textAccentStrong}>
            {cartAllInStock}
          </Text>
        </View>
        <Text variant="price">{money(stack.estimatedTotal)}</Text>
      </View>
    </Pressable>
  );
}
