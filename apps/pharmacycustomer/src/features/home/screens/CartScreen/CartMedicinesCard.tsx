import { View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { gold } from '@medmate/theme';

import type { CartLine } from '../../types/cart-detail';
import { cartAddItems, cartMedicines, cartUnfulfillable } from '../../utils/copy';
import { CartLineCard } from './CartLineCard';
import { CartSection } from './CartSection';
import { useCartScreenStyles } from './CartScreen.styles';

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
  const styles = useCartScreenStyles();
  return (
    <CartSection title={cartMedicines} icon="pill" action={cartAddItems} onAction={onAdd}>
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
    </CartSection>
  );
}
