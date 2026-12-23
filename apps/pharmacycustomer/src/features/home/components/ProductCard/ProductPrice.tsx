import { Text, useTheme } from '@medmate/base-components';
import { StyleSheet } from 'react-native';

import { rupeeAmount } from '../../utils/copy';
import type { ProductFacts } from '../../types/product-facts';

/** The selling price, with the MRP struck out when it is higher. */
export function ProductPrice({ product }: { product: ProductFacts }) {
  const { semantic } = useTheme();
  return (
    <>
      <Text variant="price" color={semantic.text}>
        {rupeeAmount(product.price)}
      </Text>
      {product.marked === null ? null : (
        <Text variant="caption1" color={semantic.textMuted} style={styles.struck}>
          {rupeeAmount(product.marked)}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({ struck: { textDecorationLine: 'line-through' } });
