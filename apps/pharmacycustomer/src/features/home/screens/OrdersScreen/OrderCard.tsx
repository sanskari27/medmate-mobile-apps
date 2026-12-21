import { Icon, Text } from '@medmate/base-components';
import { brand, gold, semantic, status } from '@medmate/theme';
import { Image, Pressable, View } from 'react-native';

import type { CustomerOrder } from '../../types/order-detail';
import {
  orderPlacedShortId,
  orderPlacedStatusLabel,
  ordersBill,
  ordersHelp,
  ordersRxNeeded,
  ordersTrack,
} from '../../utils/copy';
import {
  formatOrderWhen,
  orderCardA11y,
  orderCardPrimaryLabel,
  orderCardSummary,
  orderNeedsRx,
  orderPayableLabel,
  orderPharmacyLabel,
  orderPharmacyMark,
  orderProgressFilled,
  orderProgressTotal,
  orderStatusIcon,
  orderStatusSubcopy,
  isActiveStatus,
} from '../../utils/orders';
import { openProductLabel, openProductPhotoLabel } from '../../utils/product';
import { ordersStyles as styles } from './OrdersScreen.styles';

export type OrderCardProps = {
  order: CustomerOrder;
  onTrack: () => void;
  onView: () => void;
  onHelp: () => void;
  onBill: () => void;
  onProduct: (productId: string) => void;
};

export function OrderCard({ order, onTrack, onView, onHelp, onBill, onProduct }: OrderCardProps) {
  const filled = orderProgressFilled(order.status);
  const total = orderProgressTotal();
  const active = isActiveStatus(order.status);
  const primary = () => (active ? onTrack() : onView());
  const rx = orderNeedsRx(order);

  return (
    <View style={styles.card} accessibilityLabel={orderCardA11y(order)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${orderPlacedStatusLabel(order.status)}. ${ordersTrack}`}
        onPress={onTrack}
        style={styles.statusBlock}
      >
        <View style={styles.statusTop}>
          <View style={styles.statusIcon}>
            <Icon name={orderStatusIcon(order.status)} size={12} color={brand.forest} />
          </View>
          <View style={styles.statusCopy}>
            <Text variant="subheadlineEmphasized" color={semantic.textOnBrand} numberOfLines={1}>
              {orderPlacedStatusLabel(order.status)}
            </Text>
          </View>
          <Text variant="footnoteEmphasized" color={gold[300]}>
            {ordersTrack} ›
          </Text>
        </View>
        <View style={styles.progressRow}>
          {Array.from({ length: total }, (_, index) => (
            <View
              key={index}
              style={[styles.progressSeg, index < filled ? styles.progressSegOn : null]}
            />
          ))}
        </View>
        {orderStatusSubcopy(order) ? (
          <Text variant="caption1" color={semantic.textOnBrand} numberOfLines={2}>
            {orderStatusSubcopy(order)}
          </Text>
        ) : null}
      </Pressable>

      <View style={styles.cardBody}>
        <View style={styles.pharmacyRow}>
          <View style={styles.avatar}>
            <Text variant="footnoteEmphasized" color={brand.forest}>
              {orderPharmacyMark(order)}
            </Text>
          </View>
          <View style={styles.pharmacyCopy}>
            <Text variant="subheadlineEmphasized" numberOfLines={1}>
              {orderPharmacyLabel(order)}
            </Text>
            <Text variant="caption1" color={semantic.textMuted} numberOfLines={1}>
              {`${orderPlacedShortId(order.id)} · ${formatOrderWhen(order.createdAt)}`}
            </Text>
          </View>
        </View>

        <View style={styles.itemsRow}>
          <View style={styles.thumbs}>
            {order.lines.slice(0, 3).map((line) => (
              <Pressable
                key={line.productId}
                accessibilityRole="button"
                accessibilityLabel={openProductPhotoLabel(line.name)}
                onPress={() => onProduct(line.productId)}
                style={styles.thumb}
              >
                {line.image ? (
                  <Image source={{ uri: line.image }} style={styles.thumbImage} />
                ) : (
                  <Icon name="pill" size={16} color={brand.green} />
                )}
              </Pressable>
            ))}
          </View>
          <View style={styles.itemsCopy}>
            {order.lines.length > 0 ? (
              <View>
                {order.lines.map((line) => (
                  <Pressable
                    key={line.productId}
                    accessibilityRole="button"
                    accessibilityLabel={openProductLabel(line.name)}
                    onPress={() => onProduct(line.productId)}
                  >
                    <Text variant="footnote" color={semantic.textSecondary} numberOfLines={1}>
                      {line.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {rx ? (
              <View style={styles.rx}>
                <Icon name="id" size={12} color={status.red} />
                <Text variant="caption1" color={status.red}>
                  {ordersRxNeeded}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.footerCopy}>
            <Text variant="title3">{orderPayableLabel(order)}</Text>
            <Text variant="caption1" color={semantic.textMuted} numberOfLines={1}>
              {orderCardSummary(order)}
            </Text>
          </View>
          <View style={styles.footerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${ordersHelp}. ${orderPlacedShortId(order.id)}`}
              onPress={onHelp}
              style={styles.action}
            >
              <Icon name="help" size={18} color={brand.green} />
              <Text variant="caption1" color={brand.green}>
                {ordersHelp}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ordersBill}
              onPress={onBill}
              style={styles.action}
            >
              <Icon name="card" size={18} color={brand.green} />
              <Text variant="caption1" color={brand.green}>
                {ordersBill}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={orderCardPrimaryLabel(order.status)}
          onPress={primary}
          style={styles.primary}
        >
          <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
            {orderCardPrimaryLabel(order.status)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
