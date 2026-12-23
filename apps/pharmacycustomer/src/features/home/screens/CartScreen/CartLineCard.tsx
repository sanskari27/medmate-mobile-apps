import { View } from 'react-native';
import { Text, useTheme, Pressable } from '@medmate/base-components';
import { radii } from '@medmate/theme';

import { CartQtyControl } from '../../components/CartQtyControl/CartQtyControl';
import { ProductPhoto, RxTag } from '../../components/ProductCard';
import type { CartLine } from '../../types/cart-detail';
import { money } from '../../utils/cart-detail';
import { openProductLabel, openProductPhotoLabel } from '../../utils/product';
import { useCartScreenStyles } from './CartScreen.styles';

export type CartLineCardProps = {
  line: CartLine;
  disabled: boolean;
  onOpen: () => void;
  onQty: (qty: number) => void;
};

export function CartLineCard({ line, disabled, onOpen, onQty }: CartLineCardProps) {
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
  const hasDiscount =
    line.onlineMrp !== null &&
    line.onlinePrice !== null &&
    line.onlineMrp !== line.onlinePrice &&
    Number(line.onlineMrp) > Number(line.onlinePrice);

  return (
    <View style={styles.line}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openProductPhotoLabel(line.name)}
        onPress={onOpen}
      >
        <ProductPhoto image={line.image} radius={radii.md} style={styles.thumb} />
      </Pressable>
      <View style={styles.lineBody}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={openProductLabel(line.name)}
          onPress={onOpen}
        >
          <Text variant="cardName" numberOfLines={2}>
            {line.name}
          </Text>
        </Pressable>
        <View style={styles.linePrice}>
          <Text variant="price">{line.lineTotal ? money(line.lineTotal) : '—'}</Text>
          {line.requiresPrescription ? <RxTag /> : null}
        </View>
        <View style={styles.linePrice}>
          {line.onlinePrice && line.qty > 1 ? (
            <Text variant="caption1" color={semantic.textMuted}>
              {money(line.onlinePrice)} each
            </Text>
          ) : null}
          {hasDiscount ? (
            <Text variant="caption1" color={semantic.textMuted} style={styles.mrp}>
              MRP {money(line.onlineMrp!)}
            </Text>
          ) : null}
        </View>
      </View>
      <CartQtyControl
        name={line.name}
        qty={line.qty}
        disabled={disabled}
        style={styles.lineQty}
        onChange={onQty}
      />
    </View>
  );
}
