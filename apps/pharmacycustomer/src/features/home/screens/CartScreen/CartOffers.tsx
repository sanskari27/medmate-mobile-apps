import { Pressable, ScrollView, View } from 'react-native';
import { Icon, Text, useTheme } from '@medmate/base-components';
import { brand } from '@medmate/theme';

import type { StoreCoupon } from '../../types/shelf';
import {
  cartClearCoupon,
  cartOfferBest,
  cartOfferSaveHint,
  cartOfferSavedHint,
  cartOffers,
  cartOffersEmpty,
  cartOffersNote,
  cartViewAllOffers,
} from '../../utils/copy';
import { money } from '../../utils/cart-detail';
import { bestCouponId, couponFigure, sameCode } from '../../utils/offers';
import { CartSection } from './CartSection';
import { useCartScreenStyles } from './CartScreen.styles';

export type CartOffersProps = {
  coupons: StoreCoupon[];
  appliedCode: string | null;
  appliedProblem: string | null;
  discount: string;
  busy: boolean;
  onViewAll: () => void;
  onApply: (code: string) => void;
  onClear: () => void;
};

export function CartOffers({
  coupons,
  appliedCode,
  appliedProblem,
  discount,
  busy,
  onViewAll,
  onApply,
  onClear,
}: CartOffersProps) {
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
  const best = bestCouponId(coupons);
  const tickets = ticketsFor(coupons, appliedCode);

  return (
    <CartSection title={cartOffers} icon="percent" action={cartViewAllOffers} onAction={onViewAll}>
      {tickets.length === 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cartViewAllOffers}
          onPress={onViewAll}
          style={styles.offersEmptyRow}
        >
          <Text variant="footnote" color={semantic.textMuted} style={{ flex: 1 }}>
            {cartOffersEmpty}
          </Text>
          <Icon name="chev-r" size={14} color={semantic.textMuted} />
        </Pressable>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.stackRail}
          contentContainerStyle={styles.offersRail}
        >
          {tickets.map((coupon) => {
            const applied = sameCode(coupon.code, appliedCode);
            const highlight = applied || coupon.id === best;
            return (
              <OfferTicket
                key={coupon.id}
                coupon={coupon}
                best={coupon.id === best}
                applied={applied}
                problem={applied ? appliedProblem : null}
                discount={discount}
                highlight={highlight}
                busy={busy}
                onPress={() => {
                  if (applied) onClear();
                  else onApply(coupon.code);
                }}
              />
            );
          })}
        </ScrollView>
      )}

      <Text variant="caption1" color={semantic.textMuted}>
        {cartOffersNote}
      </Text>
    </CartSection>
  );
}

function OfferTicket({
  coupon,
  best,
  applied,
  problem,
  discount,
  highlight,
  busy,
  onPress,
}: {
  coupon: StoreCoupon;
  best: boolean;
  applied: boolean;
  problem: string | null;
  discount: string;
  highlight: boolean;
  busy: boolean;
  onPress: () => void;
}) {
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
  const hint = ticketHint(coupon, applied, problem, discount);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={applied ? cartClearCoupon : `${coupon.code}. ${hint}`}
      accessibilityState={{ disabled: busy, selected: applied }}
      disabled={busy}
      onPress={onPress}
      style={[styles.offerTicket, highlight ? styles.offerTicketBest : styles.offerTicketIdle]}
    >
      <View style={[styles.offerIcon, highlight ? styles.offerIconBest : styles.offerIconIdle]}>
        <Icon name="percent" size={14} color={highlight ? semantic.savings : semantic.textBrand} />
      </View>
      <View style={styles.offerCopy}>
        <View style={styles.offerCodeRow}>
          <Text variant="cardName" numberOfLines={1}>
            {coupon.code}
          </Text>
          {best ? (
            <View style={styles.offerBestPill}>
              <Text variant="caption2" color={brand.gold}>
                {cartOfferBest}
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          variant="caption1"
          color={highlight ? semantic.savings : semantic.textMuted}
          numberOfLines={2}
        >
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

function ticketsFor(coupons: StoreCoupon[], appliedCode: string | null): StoreCoupon[] {
  if (appliedCode === null) return coupons;
  if (coupons.some((coupon) => sameCode(coupon.code, appliedCode))) return coupons;
  return [
    {
      id: `applied-${appliedCode}`,
      code: appliedCode,
      title: appliedCode,
      discountType: 'flat',
      discountValue: '0.00',
    },
    ...coupons,
  ];
}

function ticketHint(
  coupon: StoreCoupon,
  applied: boolean,
  problem: string | null,
  discount: string,
): string {
  if (applied) {
    if (problem && problem.trim().length > 0) return problem;
    if (Number(discount) > 0) return cartOfferSavedHint(money(discount));
    return cartClearCoupon;
  }
  return cartOfferSaveHint(couponFigure(coupon));
}
