import { Image, Pressable, View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import { CartQtyControl } from '../CartQtyControl/CartQtyControl';
import type { OrderAgainItem } from '../../utils/order-again';
import { orderAgainUnitCount } from '../../utils/order-again';
import { money } from '../../utils/cart-detail';
import {
  orderAgainAccent,
  orderAgainLead,
  orderAgainMyOrders,
  orderAgainQtyLabel,
  orderAgainReorder,
  orderAgainReorderHint,
  orderAgainTitle,
} from '../../utils/copy';
import { openProductLabel } from '../../utils/product';
import { orderAgainRailStyles as styles } from './OrderAgainRail.styles';

export type OrderAgainRailProps = {
  items: OrderAgainItem[];
  preview: OrderAgainItem[];
  basket: Record<string, number>;
  onMyOrders: () => void;
  onReorder: () => void;
  onOpen: (productId: string) => void;
  onQty: (productId: string, qty: number) => void;
};

export function OrderAgainRail({
  items,
  preview,
  basket,
  onMyOrders,
  onReorder,
  onOpen,
  onQty,
}: OrderAgainRailProps) {
  if (preview.length === 0) return null;
  const unitCount = orderAgainUnitCount(items);
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text variant="sectionTitle" style={styles.title}>
          {orderAgainLead}{' '}
          <Text variant="sectionTitle" color={semantic.action}>
            {orderAgainAccent}
          </Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${orderAgainMyOrders}. ${orderAgainTitle}`}
          onPress={onMyOrders}
          style={styles.myOrders}
        >
          <Text variant="captionStrong" color={semantic.action}>
            {orderAgainMyOrders}
          </Text>
          <Icon name="chev-r" size={14} color={semantic.action} />
        </Pressable>
      </View>
      <View style={styles.card}>
        {preview.map((item, index) => (
          <View key={item.productId}>
            {index > 0 ? <View style={styles.divider} /> : null}
            <OrderAgainRow
              item={item}
              qty={basket[item.productId] ?? 0}
              onOpen={() => onOpen(item.productId)}
              onQty={(qty) => onQty(item.productId, qty)}
            />
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${orderAgainReorder}. ${orderAgainReorderHint(unitCount)}`}
          onPress={onReorder}
          style={styles.reorder}
        >
          <View style={styles.reorderIcon}>
            <Icon name="refill" size={18} color={brand.green} />
          </View>
          <View style={styles.reorderCopy}>
            <Text variant="subheadlineEmphasized" color={semantic.text}>
              {orderAgainReorder}
            </Text>
            <Text variant="caption1" color={semantic.textMuted}>
              {orderAgainReorderHint(unitCount)}
            </Text>
          </View>
          <Icon name="chev-r" size={16} color={semantic.textFaint} />
        </Pressable>
      </View>
    </View>
  );
}

function OrderAgainRow({
  item,
  qty,
  onOpen,
  onQty,
}: {
  item: OrderAgainItem;
  qty: number;
  onOpen: () => void;
  onQty: (qty: number) => void;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openProductLabel(item.name)}
        onPress={onOpen}
        style={styles.identity}
      >
        <View style={styles.photo}>
          {item.image === null ? (
            <Icon name="pill" size={22} color={brand.green} />
          ) : (
            <Image accessible={false} source={{ uri: item.image }} style={styles.photoImage} />
          )}
        </View>
        <View style={styles.copy}>
          <Text variant="subheadlineEmphasized" color={semantic.text} numberOfLines={2}>
            {item.name}
          </Text>
          <Text variant="caption1" color={semantic.textMuted}>
            {orderAgainQtyLabel(item.qty)}
          </Text>
          <View style={styles.priceRow}>
            <Text variant="subheadlineEmphasized" color={semantic.text}>
              {money(item.unitPrice)}
            </Text>
          </View>
        </View>
      </Pressable>
      <View style={styles.addSlot}>
        <CartQtyControl name={item.name} qty={qty} addStyle={styles.add} onChange={onQty} />
      </View>
    </View>
  );
}
