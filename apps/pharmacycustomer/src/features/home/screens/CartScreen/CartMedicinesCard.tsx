import { Pressable, View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, gold } from '@medmate/theme';

import type { CartLine } from '../../types/cart-detail';
import { cartAddItems, cartMedicines, cartUnfulfillable } from '../../utils/copy';
import { CartLineCard } from './CartLineCard';
import { cartScreenStyles as styles } from './CartScreen.styles';

export type CartMedicinesCardProps = {
  lines: CartLine[];
  unfulfillable: string[];
  disabled: boolean;
  onAdd: () => void;
  onOpen: (productId: string) => void;
  onQty: (productId: string, qty: number) => void;
};

export function CartMedicinesCard({
  lines,
  unfulfillable,
  disabled,
  onAdd,
  onOpen,
  onQty,
}: CartMedicinesCardProps) {
  const [lead, accent] = cartMedicines.split(' ');

  return (
    <View style={styles.stepCard}>
      <View style={styles.stepHead}>
        <View style={styles.stepTitleRow}>
          <View style={styles.stepBadge}>
            <Text variant="caption2" color={gold[300]}>
              1
            </Text>
          </View>
          <Text variant="title3">
            {lead}{' '}
            <Text variant="title3" color={brand.green}>
              {accent}
            </Text>
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={cartAddItems} onPress={onAdd}>
          <Text variant="callout" color={brand.green}>
            {cartAddItems}
          </Text>
        </Pressable>
      </View>

      {unfulfillable.length > 0 ? (
        <View style={styles.callout}>
          <Icon name="alert" size={16} color={gold[300]} />
          <Text variant="footnote" style={{ flex: 1 }}>
            {cartUnfulfillable(unfulfillable)}
          </Text>
        </View>
      ) : null}

      {lines.map((line, index) => (
        <View key={line.productId} style={index > 0 ? styles.lineDivider : null}>
          <CartLineCard
            line={line}
            disabled={disabled}
            onOpen={() => onOpen(line.productId)}
            onQty={(qty) => onQty(line.productId, qty)}
          />
        </View>
      ))}
    </View>
  );
}
