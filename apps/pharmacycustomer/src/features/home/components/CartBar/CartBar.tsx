import { Icon, Pressable, Rise, Text, useTheme } from '@medmate/base-components';
import { brand } from '@medmate/theme';
import { View } from 'react-native';

import { useAppSelector } from '../../../../hooks/use-store';
import { selectCart } from '../../../../store/selectors';
import { isZero, itemCount, money } from '../../utils/cart-detail';
import { cartBarItems, cartBarLabel, cartBarView } from '../../utils/copy';
import { useCartBarStyles } from './CartBar.styles';

/** What is in the cart and the way to it. Shows nothing while the cart is empty. */
export function CartBar({ onOpen, inset = 0 }: { onOpen: () => void; inset?: number }) {
  const styles = useCartBarStyles();
  const { semantic } = useTheme();
  const { lines, totals } = useAppSelector(selectCart);
  if (lines.length === 0) return null;
  const items = cartBarItems(itemCount(lines));
  // No nearby pharmacy has these items, so there is no price yet.
  const total = isZero(totals.merchandise) ? null : money(totals.merchandise);
  return (
    <Rise style={[styles.wrap, { paddingBottom: inset }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cartBarLabel(items, total)}
        onPress={onOpen}
        style={styles.bar}
      >
        <View style={styles.badge}>
          <Icon name="bag" size={20} color={semantic.textAccentStrong} />
        </View>
        <View style={styles.copy}>
          <Text variant="caption1" color={semantic.textMuted}>
            {items}
          </Text>
          {total === null ? null : (
            <Text variant="subheadlineEmphasized" color={semantic.text}>
              {total}
            </Text>
          )}
        </View>
        <View style={styles.open}>
          <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
            {cartBarView}
          </Text>
          <Icon name="chev-r" size={16} color={brand.gold} />
        </View>
      </Pressable>
    </Rise>
  );
}
