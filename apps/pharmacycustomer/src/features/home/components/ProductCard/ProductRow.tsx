import { Text, useTheme, Pressable } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';
import { StyleSheet, View } from 'react-native';

import type { ProductFacts } from '../../types/product-facts';
import { openProductLabel, openProductPhotoLabel } from '../../utils/product';
import { CartQtyControl } from '../CartQtyControl';
import { ProductPhoto } from './ProductPhoto';
import { ProductPrice } from './ProductPrice';
import { RxTag } from './RxTag';

export function ProductRow({
  product,
  qty,
  onOpen,
  onQty,
}: {
  product: ProductFacts;
  qty: number;
  onOpen: () => void;
  onQty: (qty: number) => void;
}) {
  const { semantic } = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openProductLabel(product.name)}
        onPress={onOpen}
        style={styles.copy}
      >
        <Text variant="subheadlineEmphasized" color={semantic.text}>
          {product.name}
        </Text>
        {product.detail === null ? null : (
          <Text variant="caption1" color={semantic.textMuted} numberOfLines={2}>
            {product.detail}
          </Text>
        )}
        <View style={styles.price}>
          <ProductPrice product={product} />
          {product.rxRequired ? <RxTag /> : null}
        </View>
      </Pressable>
      <View style={styles.media}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={openProductPhotoLabel(product.name)}
          onPress={onOpen}
        >
          <ProductPhoto
            image={product.image}
            off={product.off}
            radius={radii.lg}
            style={styles.photo}
          />
        </Pressable>
        <CartQtyControl name={product.name} qty={qty} style={styles.add} onChange={onQty} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  copy: { flex: 1, gap: spacing.xs },
  price: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  media: { width: spacing.giant * 2 + spacing.md },
  photo: {
    height: spacing.giant * 2,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  add: { marginTop: -spacing.lg, marginHorizontal: spacing.sm },
});
