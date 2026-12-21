import { Image, Pressable, View } from 'react-native';
import { Icon, QuantityStepper, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import type { CartLine } from '../../types/cart-detail';
import { money } from '../../utils/cart-detail';
import { searchRxMark } from '../../utils/copy';
import { openProductLabel, openProductPhotoLabel } from '../../utils/product';
import { cartScreenStyles as styles } from './CartScreen.styles';

export type CartLineCardProps = {
  line: CartLine;
  disabled: boolean;
  onOpen: () => void;
  onQty: (qty: number) => void;
};

export function CartLineCard({ line, disabled, onOpen, onQty }: CartLineCardProps) {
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
        style={styles.thumb}
      >
        {line.image !== null ? (
          <Image
            accessible={false}
            resizeMode="contain"
            source={{ uri: line.image }}
            style={styles.thumbPhoto}
          />
        ) : (
          <Icon name="pill" size={16} color={brand.forest} />
        )}
      </Pressable>
      <View style={styles.lineBody}>
        <View style={styles.lineTop}>
          <View style={styles.lineNameBlock}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={openProductLabel(line.name)}
              onPress={onOpen}
            >
              <Text variant="footnote">{line.name}</Text>
            </Pressable>
            {line.requiresPrescription ? (
              <View style={styles.rxPill}>
                <Text variant="caption2" color={semantic.textOnBrand}>
                  {searchRxMark}
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.linePrice}>
            <Text variant="footnote">{line.lineTotal ? money(line.lineTotal) : '—'}</Text>
            {line.onlinePrice ? (
              <Text variant="caption2" color={semantic.textMuted}>
                {money(line.onlinePrice)} each
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.lineActions}>
          {hasDiscount ? (
            <Text variant="caption2" color={semantic.textMuted} style={styles.mrp}>
              MRP {money(line.onlineMrp!)}
            </Text>
          ) : (
            <View />
          )}
          <QuantityStepper value={line.qty} min={0} max={99} disabled={disabled} onChange={onQty} />
        </View>
      </View>
    </View>
  );
}
