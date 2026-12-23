import { Pressable, ScrollView, View } from 'react-native';
import { SectionHeader, Text, useTheme } from '@medmate/base-components';
import { brand } from '@medmate/theme';

import type { StoreCoupon } from '../../types/shelf';
import {
  offersOff,
  offersRailAccent,
  offersRailEmpty,
  offersRailLead,
  offersRailNote,
  offersRailTitle,
  seeAllOffers,
} from '../../utils/copy';
import { couponFigure, couponOffLabel } from '../../utils/offers';
import { useOffersRailStyles } from './OffersRail.styles';

export type OffersRailProps = {
  coupons: StoreCoupon[];
  onSeeAll: () => void;
};

export function OffersRail({ coupons, onSeeAll }: OffersRailProps) {
  const styles = useOffersRailStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <SectionHeader
          title={offersRailLead}
          accent={offersRailAccent}
          actionLabel={seeAllOffers}
          actionHint={`${seeAllOffers}. ${offersRailTitle}`}
          onAction={onSeeAll}
        />
      </View>
      {coupons.length === 0 ? (
        <Text variant="bodyMedium" color={semantic.textMuted} style={styles.empty}>
          {offersRailEmpty}
        </Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {coupons.map((coupon, index) => (
            <OfferTicket
              key={coupon.id}
              coupon={coupon}
              forest={index % 2 === 0}
              onPress={onSeeAll}
            />
          ))}
        </ScrollView>
      )}
      <Text variant="caption1" color={semantic.textMuted} style={styles.note}>
        {offersRailNote}
      </Text>
    </View>
  );
}

function OfferTicket({
  coupon,
  forest,
  onPress,
}: {
  coupon: StoreCoupon;
  forest: boolean;
  onPress: () => void;
}) {
  const styles = useOffersRailStyles();
  const theme = useTheme();
  const figureColor = forest ? brand.gold : theme.gold.ink;
  const titleColor = forest ? theme.semantic.textOnBrand : theme.semantic.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${couponOffLabel(coupon)}. ${coupon.code}. ${coupon.title}`}
      onPress={onPress}
      style={[styles.card, forest ? styles.cardForest : styles.cardGold]}
    >
      <View style={styles.figure}>
        <Text variant="title2" color={figureColor} style={styles.figureCopy}>
          {couponFigure(coupon)}
        </Text>
        <Text variant="caption1" color={figureColor} style={styles.figureCopy}>
          {offersOff}
        </Text>
      </View>
      <View style={[styles.divider, forest ? styles.dividerForest : styles.dividerGold]} />
      <View style={styles.body}>
        <Text variant="subheadlineEmphasized" color={titleColor} numberOfLines={1}>
          {coupon.code}
        </Text>
        <Text variant="caption1" color={titleColor} numberOfLines={2}>
          {coupon.title}
        </Text>
      </View>
      <View pointerEvents="none" style={styles.notch} />
    </Pressable>
  );
}
