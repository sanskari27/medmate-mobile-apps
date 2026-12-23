import { Text, themedStyles, useTheme, Pressable } from '@medmate/base-components';
import { hairline, radii, spacing } from '@medmate/theme';
import { StyleSheet, View } from 'react-native';

import type { ProductFacts } from '../../types/product-facts';
import { openProductLabel } from '../../utils/product';
import { CartQtyControl } from '../CartQtyControl';
import { ProductPhoto } from './ProductPhoto';
import { ProductPrice } from './ProductPrice';

const photoShape = 0.72;
const addHeight = spacing.xxxl;

export function ProductCard({
  product,
  width,
  qty,
  onOpen,
  onQty,
}: {
  product: ProductFacts;
  width: number;
  qty: number;
  onOpen: () => void;
  onQty: (qty: number) => void;
}) {
  const styles = useProductCardStyles();
  const { semantic } = useTheme();
  const photoHeight = Math.round(width * photoShape);
  return (
    <View style={[styles.card, { width }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openProductLabel(product.name)}
        onPress={onOpen}
        style={styles.body}
      >
        <ProductPhoto
          image={product.image}
          off={product.off}
          style={[styles.photo, { height: photoHeight }]}
        />
        <View style={styles.copy}>
          <Text variant="subheadlineEmphasized" color={semantic.text} numberOfLines={2}>
            {product.name}
          </Text>
          {product.detail === null ? null : (
            <Text variant="caption1" color={semantic.textMuted} numberOfLines={1}>
              {product.detail}
            </Text>
          )}
          <View style={styles.price}>
            <ProductPrice product={product} />
          </View>
        </View>
      </Pressable>
      <CartQtyControl
        name={product.name}
        qty={qty}
        style={[styles.add, { top: photoHeight - addHeight / 2 }, qty > 0 ? styles.counting : null]}
        onChange={onQty}
      />
    </View>
  );
}

const useProductCardStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    card: {
      overflow: 'hidden',
      borderWidth: hairline,
      borderColor: semantic.border,
      borderRadius: radii.xl,
      backgroundColor: semantic.surface,
    },
    body: { flexGrow: 1 },
    photo: { padding: spacing.md },
    copy: {
      flexGrow: 1,
      gap: spacing.xxs,
      paddingHorizontal: spacing.md,
      paddingTop: spacing.xl,
      paddingBottom: spacing.md,
    },
    price: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginTop: 'auto',
      paddingTop: spacing.xs,
    },
    add: { position: 'absolute', right: spacing.sm, width: spacing.giant + spacing.md },
    counting: { width: spacing.giant * 2 },
  }),
);
