import { Pressable, View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import type { CartTotals } from '../../types/cart-detail';
import { isZero, money } from '../../utils/cart-detail';
import {
  cartBillAccent,
  cartBillDetail,
  cartBillLead,
  cartChargesBody,
  cartChargesMean,
  cartCodFeeLabel,
  cartDeliveryLabel,
  cartDiscountLabel,
  cartHandlingLabel,
  cartInstantFeeLabel,
  cartMedicinesLabel,
  cartNoDeliveryFee,
  cartPlatformLabel,
  cartSavingsLead,
  cartSavingsTail,
  cartTaxLabel,
  cartToPay,
} from '../../utils/copy';
import { cartScreenStyles as styles } from './CartScreen.styles';

export type CartBillProps = {
  totals: CartTotals;
  count: number;
  saved: number;
  chargesOpen: boolean;
  onToggleCharges: () => void;
};

export function CartBill({ totals, count, saved, chargesOpen, onToggleCharges }: CartBillProps) {
  return (
    <View style={styles.card}>
      <Text variant="title3">
        {cartBillLead}{' '}
        <Text variant="title3" color={brand.green}>
          {cartBillAccent}
        </Text>
      </Text>
      <BillRow label={`${cartMedicinesLabel} (${count})`} value={money(totals.merchandise)} />
      <BillRow
        label={cartDeliveryLabel}
        value={isZero(totals.delivery) ? cartNoDeliveryFee : money(totals.delivery)}
      />
      {!isZero(totals.discount) ? (
        <BillRow label={cartDiscountLabel} value={`−${money(totals.discount)}`} />
      ) : null}
      {!isZero(totals.handlingFee) ? (
        <BillRow label={cartHandlingLabel} value={money(totals.handlingFee)} />
      ) : null}
      {!isZero(totals.platformFee) ? (
        <BillRow label={cartPlatformLabel} value={money(totals.platformFee)} />
      ) : null}
      {!isZero(totals.taxTotal) ? (
        <BillRow label={cartTaxLabel} value={money(totals.taxTotal)} />
      ) : null}
      {!isZero(totals.codFee) ? (
        <BillRow label={cartCodFeeLabel} value={money(totals.codFee)} />
      ) : null}
      {!isZero(totals.instantFee) ? (
        <BillRow label={cartInstantFeeLabel} value={money(totals.instantFee)} />
      ) : null}
      <View style={styles.billTotal}>
        <Text variant="callout">{cartToPay}</Text>
        <Text variant="callout">{money(totals.payable)}</Text>
      </View>
      {saved > 0 ? (
        <View style={styles.savings}>
          <Icon name="percent" size={14} color={brand.forest} />
          <Text variant="footnote" color={brand.forest} style={{ flex: 1 }}>
            {cartSavingsLead}
            {money(String(saved))}
            {cartSavingsTail}
          </Text>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cartChargesMean}
        onPress={onToggleCharges}
        style={styles.fold}
      >
        <Text variant="footnote" color={semantic.textMuted}>
          {chargesOpen ? cartBillDetail : cartChargesMean}
        </Text>
        <Icon name={chargesOpen ? 'chev-d' : 'chev-r'} size={14} color={semantic.textMuted} />
      </Pressable>
      {chargesOpen ? (
        <Text variant="footnote" color={semantic.textMuted}>
          {cartChargesBody}
        </Text>
      ) : null}
    </View>
  );
}

function BillRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.billRow}>
      <Text variant="footnote" color={semantic.textMuted}>
        {label}
      </Text>
      <Text variant="footnote">{value}</Text>
    </View>
  );
}
