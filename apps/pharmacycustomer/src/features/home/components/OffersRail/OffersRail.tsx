import { Pressable, ScrollView, View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, gold, semantic } from '@medmate/theme';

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
import { offersRailStyles as styles } from './OffersRail.styles';

export type OffersRailProps = {
  coupons: StoreCoupon[];
  onSeeAll: () => void;
};

export function OffersRail({ coupons, onSeeAll }: OffersRailProps) {
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text variant="sectionTitle" style={styles.title}>
          {offersRailLead}{' '}
          <Text variant="sectionTitle" color={semantic.action}>
            {offersRailAccent}
          </Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${seeAllOffers}. ${offersRailTitle}`}
          onPress={onSeeAll}
          style={styles.seeAll}
        >
          <Text variant="captionStrong" color={semantic.action}>
            {seeAllOffers}
          </Text>
          <Icon name="chev-r" size={14} color={semantic.action} />
        </Pressable>
      </View>
      {coupons.length === 0 ? (
        <Text variant="body" color={semantic.textMuted} style={styles.empty}>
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
      <Text variant="caption1" color={semantic.textFaint} style={styles.note}>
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
  const figureColor = forest ? gold[300] : brand.forest;
  const codeColor = forest ? gold[300] : brand.forest;
  const titleColor = forest ? semantic.textOnBrand : brand.forest;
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
        <View style={[styles.codePill, forest ? styles.codePillForest : styles.codePillGold]}>
          <Text variant="caption1" color={codeColor}>
            {coupon.code}
          </Text>
        </View>
        <Text variant="caption1" color={titleColor} numberOfLines={2}>
          {coupon.title}
        </Text>
      </View>
      <View pointerEvents="none" style={styles.notch} />
    </Pressable>
  );
}
