import { useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  Button,
  Float,
  Gradient,
  Icon,
  Text,
  useTheme,
  type IconName,
  Pressable,
} from '@medmate/base-components';
import { brand, neutral, radii, semantic, spacing } from '@medmate/theme';

import { Chip } from '../../../../shared/components/Chip/Chip';
import type { HomeCoupon } from '../../types/home';
import {
  categoryChipLabel,
  deliveryLine,
  homeAll,
  homeUpload,
  offersLabel,
  searchLabel,
  searchUpload,
  sourceAction,
  sourceEyebrow,
  sourceNote,
  sourceTitle,
} from '../../utils/copy';
import { slideStyles, useHomeHeroStyles } from './HomeHero.styles';

export type HomeHeroProps = {
  /** Minutes from the nearest open pharmacy, or null when none is known. */
  minutes: number | null;
  categories: string[];
  coupons: HomeCoupon[];
  onSearchPress: () => void;
  onUploadPress: () => void;
  onRequestPress?: () => void;
  onCouponPress?: () => void;
  onCategoryPress: (category: string) => void;
  /** False while another screen covers Home, so the header icons rest. */
  awake?: boolean;
};

const floats: { icon: IconName; size: number; top: number; left: `${number}%`; turn: string }[] = [
  { icon: 'pill', size: 36, top: spacing.xs, left: '86%', turn: '-10deg' },
  { icon: 'flask', size: 32, top: 0, left: '64%', turn: '8deg' },
  { icon: 'steth', size: 36, top: spacing.huge * 3, left: '14%', turn: '12deg' },
  { icon: 'shield', size: 32, top: spacing.huge * 3, left: '88%', turn: '-8deg' },
];

export function bannerPage(offset: number, pageWidth: number): number {
  if (pageWidth <= 0) return 0;
  const page = Math.round(offset / pageWidth);
  if (page <= 0) return 0;
  return page;
}

export function slideLabel(index: number): string {
  return `Slide ${index + 1}`;
}

function SourceCard({ onRequestPress = () => undefined }: { onRequestPress?: () => void }) {
  return (
    <View style={slideStyles.source}>
      <View pointerEvents="none" style={slideStyles.ring} />
      <View pointerEvents="none" style={slideStyles.ringInner} />
      <View style={slideStyles.sourceCopy}>
        <Text variant="eyebrow" color={brand.forest}>
          {sourceEyebrow}
        </Text>
        <Text variant="title3" color={brand.forest}>
          {sourceTitle}
        </Text>
        <Text variant="footnote" color={neutral.ink2}>
          {sourceNote}
        </Text>
        <Button
          label={sourceAction}
          tone="forest"
          chevron
          style={slideStyles.sourceButton}
          onPress={onRequestPress}
        />
      </View>
      <View pointerEvents="none" style={slideStyles.sourceArt}>
        <View style={slideStyles.searchOrb}>
          <Icon name="search" size={24} color={brand.gold} />
        </View>
        <View style={[slideStyles.tile, slideStyles.tilePill]}>
          <Icon name="pill" size={16} color={brand.green} />
        </View>
        <View style={[slideStyles.tile, slideStyles.tilePhone]}>
          <Icon name="phone" size={16} color={brand.green} />
        </View>
      </View>
    </View>
  );
}

function CouponSlide({ coupon }: { coupon: HomeCoupon }) {
  const [failed, setFailed] = useState(false);
  if (coupon.banner.url.length > 0 && !failed) {
    return (
      <Image
        accessible={false}
        source={{ uri: coupon.banner.url }}
        onError={() => setFailed(true)}
        style={slideStyles.banner}
      />
    );
  }
  return (
    <Gradient token="gold" radius={radii.xxxl} style={slideStyles.coupon}>
      <Text variant="title2" color={brand.forest} numberOfLines={2}>
        {coupon.title}
      </Text>
      <View style={slideStyles.couponCode}>
        <Text variant="controlSmall" color={brand.forest}>
          {coupon.code}
        </Text>
      </View>
    </Gradient>
  );
}

export function HomeHero({
  minutes,
  categories,
  coupons,
  onSearchPress,
  onUploadPress,
  onRequestPress,
  onCouponPress = () => undefined,
  onCategoryPress,
  awake = true,
}: HomeHeroProps) {
  const { width } = useWindowDimensions();
  const styles = useHomeHeroStyles();
  const theme = useTheme();
  const [page, setPage] = useState(0);
  const slides = coupons.length + 1;

  return (
    <View style={styles.mast}>
      <Gradient token="brand" style={styles.fill} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {floats.map(({ icon, size, top, left, turn }, index) => (
          <View key={icon} style={[styles.float, { top, left, transform: [{ rotate: turn }] }]}>
            <Float by={index % 2 === 0 ? 8 : -8} running={awake}>
              <Icon name={icon} size={size} color={semantic.textOnBrand} />
            </Float>
          </View>
        ))}
      </View>
      <View style={styles.block}>
        <View style={styles.delivery}>
          <View style={styles.scooter}>
            <Icon name="scooter" size={16} color={brand.forest} />
          </View>
          <Text
            variant="headline"
            color={semantic.textOnBrand}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={styles.deliveryTitle}
          >
            {deliveryLine(minutes)}
          </Text>
        </View>
        <View style={styles.search}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchLabel}
            onPress={onSearchPress}
            style={styles.searchField}
          >
            <Icon name="search" size={20} color={theme.semantic.text} />
            <Text
              variant="bodyMedium"
              color={theme.semantic.textMuted}
              numberOfLines={1}
              style={styles.searchCopy}
            >
              {searchLabel}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchUpload}
            hitSlop={spacing.xs}
            onPress={onUploadPress}
            style={styles.upload}
          >
            <Icon name="rx-up" size={16} color={theme.semantic.textAccentStrong} />
            <Text variant="controlSmall" color={theme.semantic.textAccentStrong}>
              {homeUpload}
            </Text>
          </Pressable>
        </View>
      </View>
      {categories.length > 0 ? (
        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroller}
          contentContainerStyle={styles.chips}
        >
          <View style={styles.chip}>
            <Text variant="controlSmall" color={brand.forest}>
              {homeAll}
            </Text>
          </View>
          {categories.map((category) => (
            <Chip
              key={category}
              label={category}
              spoken={categoryChipLabel(category)}
              onBrand
              onPress={() => onCategoryPress(category)}
            />
          ))}
        </ScrollView>
      ) : null}
      <View style={styles.footer}>
        <ScrollView
          horizontal
          pagingEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          accessibilityLabel={offersLabel}
          onMomentumScrollEnd={(event) => {
            setPage(bannerPage(event.nativeEvent.contentOffset.x, width));
          }}
        >
          {coupons.map((coupon) => (
            <View key={coupon.id} style={[styles.slide, { width }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={coupon.title}
                onPress={onCouponPress}
              >
                <CouponSlide coupon={coupon} />
              </Pressable>
            </View>
          ))}
          <View style={[styles.slide, { width }]}>
            <SourceCard onRequestPress={onRequestPress} />
          </View>
        </ScrollView>
        {slides > 1 ? (
          <View style={slideStyles.pager}>
            {coupons.map((coupon, index) => (
              <View
                key={coupon.id}
                accessibilityLabel={slideLabel(index)}
                accessibilityState={{ selected: index === page }}
                style={[slideStyles.dot, index === page ? slideStyles.dotOn : null]}
              />
            ))}
            <View
              accessibilityLabel={slideLabel(coupons.length)}
              accessibilityState={{ selected: page === coupons.length }}
              style={[slideStyles.dot, page === coupons.length ? slideStyles.dotOn : null]}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
