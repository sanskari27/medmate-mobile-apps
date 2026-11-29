import { Button, Icon, QuantityStepper, Spinner, Text } from '@medmate/base-components';
import { brand, gold, mint, semantic, spacing } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppDispatch } from '../../../../hooks/use-store';
import { loadProduct } from '../../../care/store/care.slice';
import type {
  CatalogHit,
  ProductDetail,
  ProductOffer,
  ProductQuestion,
} from '../../../care/types/care';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { CartQtyControl } from '../../components/CartQtyControl';
import { savePharmacyLine } from '../../store/home.slice';
import { rupeeAmount, searchBack } from '../../utils/copy';
import {
  availabilityDetail,
  availabilityTitle,
  bestOffer,
  containsPack,
  deliveryFeeLabel,
  detailRows,
  eyebrow,
  formatKm,
  headline,
  headlineDiscount,
  hiddenOfferCount,
  hoursLabel,
  licenceLabel,
  offerDiscount,
  offerMarked,
  offerSelling,
  offLabel,
  openProductLabel,
  pharmacistLabel,
  pharmacyInitials,
  photoLabel,
  productAddToCart,
  productBestPrice,
  productCompare,
  productDetails,
  productDisclaimer,
  productEmpty,
  productFailed,
  productLicensed,
  productLoading,
  productNeedsPrescription,
  productNoPrescription,
  productPriceCaption,
  productPriceNote,
  productRxMark,
  productRxNote,
  productShare,
  productSimilarAccent,
  productSimilarLead,
  productSoldBy,
  productSoldNote,
  productTabLabel,
  productTabs,
  productTryAgain,
  saveLabel,
  showAllPharmacies,
  tabLines,
  taxLabel,
  visibleOffers,
  type DetailRow,
  type ProductTab,
} from '../../utils/product';
import { discountPercent, markedPrice, sellingPrice } from '../../utils/search';
import { failureNotice } from '../../utils/shelf';
import { productScreenStyles as styles } from './ProductScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function ProductScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Product'>>();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const productId = route.params.productId;
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [status, setStatus] = useState<'loading' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<ProductTab>('overview');
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setDetail(null);
    setExpanded(false);
    setTab('overview');
    setNotice(null);
    void dispatch(loadProduct(productId)).then((result) => {
      if (!active) return;
      if (loadProduct.fulfilled.match(result)) {
        setDetail(result.payload);
        return;
      }
      setStatus('failed');
    });
    return () => {
      active = false;
    };
  }, [attempt, dispatch, productId]);

  async function setQty(id: string, qty: number) {
    const result = await dispatch(savePharmacyLine({ productId: id, qty }));
    if (!savePharmacyLine.fulfilled.match(result)) {
      setNotice(failureNotice(result.payload));
      return;
    }
    setBasket((current) => {
      if (qty <= 0) {
        const next = { ...current };
        delete next[id];
        return next;
      }
      return { ...current, [id]: qty };
    });
    setNotice(null);
  }

  if (detail === null) {
    return (
      <View style={[styles.status, { paddingTop: insets.top + spacing.lg }]}>
        <StatusBar style="dark" />
        <RoundButton label={searchBack} icon="arrow-left" onPress={() => navigation.goBack()} />
        {status === 'failed' ? (
          <View style={styles.copy}>
            <Text variant="body">{productFailed}</Text>
            <Button
              label={productTryAgain}
              tone="outline"
              onPress={() => setAttempt((value) => value + 1)}
            />
          </View>
        ) : (
          <Spinner label={productLoading} />
        )}
      </View>
    );
  }

  const price = headline(detail);
  const discount = headlineDiscount(price);
  const nearest = detail.offers[0] ?? null;
  const best = bestOffer(detail.offers);
  const shown = visibleOffers(detail.offers, expanded);
  const packLine = containsPack(detail.pack);
  const category = eyebrow(detail);
  const qty = basket[detail.productId] ?? 0;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.giant * 2 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={[styles.actions, { paddingTop: insets.top }]}>
            <RoundButton label={searchBack} icon="arrow-left" onPress={() => navigation.goBack()} />
            <RoundButton
              label={productShare}
              icon="share"
              onPress={() => shareProduct(detail.name)}
            />
          </View>
          <Photos detail={detail} />
        </View>
        <View style={styles.sheet}>
          {discount !== null ? (
            <View style={styles.off}>
              <Icon name="percent" size={12} color={brand.forest} />
              <Text variant="tag" color={brand.forest}>
                {offLabel(discount)}
              </Text>
            </View>
          ) : null}
          <View style={styles.copy}>
            {category !== null ? (
              <Text variant="sectionEyebrow" color={brand.green700}>
                {category}
              </Text>
            ) : null}
            <Text variant="storeTitle" color={semantic.text}>
              {detail.name}
            </Text>
            {packLine !== null ? (
              <Text variant="bodySmall" color={semantic.textSecondary}>
                {packLine}
              </Text>
            ) : null}
            {detail.pack !== null ? (
              <Text variant="bodySmallMedium" color={semantic.textMuted}>
                {detail.pack}
              </Text>
            ) : null}
          </View>
          <View style={styles.badges}>
            <View style={[styles.badge, detail.rxRequired ? styles.badgeDanger : styles.badgeMint]}>
              <Text variant="tag" color={detail.rxRequired ? semantic.textOnBrand : brand.green700}>
                {detail.rxRequired ? productNeedsPrescription : productNoPrescription}
              </Text>
            </View>
            <View style={[styles.badge, styles.badgeSunken]}>
              <Icon name="shield" size={12} color={semantic.textSecondary} />
              <Text variant="tag" color={semantic.textSecondary}>
                {productLicensed}
              </Text>
            </View>
            {detail.productForm !== null ? (
              <View style={[styles.badge, styles.badgeGold]}>
                <Text variant="tag" color={gold.ink}>
                  {detail.productForm}
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.price}>
            <Text variant="displayPrice" color={brand.forest}>
              {rupeeAmount(price.selling)}
            </Text>
            {price.marked !== null ? (
              <Text variant="body" color={semantic.textFaint} style={styles.struck}>
                {rupeeAmount(price.marked)}
              </Text>
            ) : null}
            {price.marked !== null ? (
              <View style={[styles.badge, styles.badgeMint]}>
                <Text variant="tag" color={brand.green700}>
                  {saveLabel(price.marked - price.selling)}
                </Text>
              </View>
            ) : null}
          </View>
          {price.marked !== null ? (
            <Text variant="bodySmallMedium" color={semantic.textMuted}>
              {taxLabel(price.marked)}
            </Text>
          ) : null}
          {nearest !== null ? (
            <View style={styles.forest}>
              <View style={styles.forestIcon}>
                <Icon name="bolt" size={18} color={semantic.textOnBrand} />
              </View>
              <View style={styles.forestCopy}>
                <Text variant="bodyLargeEmphasized" color={semantic.textOnBrand}>
                  {availabilityTitle(detail.offers.length)}
                </Text>
                <Text variant="bodySmallMedium" color={mint[200]}>
                  {availabilityDetail(nearest.distanceKm)}
                </Text>
              </View>
            </View>
          ) : null}
          {detail.rxRequired ? (
            <View style={styles.rxNote}>
              <Text variant="bodySmall" color={semantic.textSecondary}>
                <Text variant="bodySmallMedium" color={semantic.danger}>
                  {productRxMark}
                </Text>
                {productRxNote}
              </Text>
            </View>
          ) : null}
          {best !== null ? (
            <View style={styles.card}>
              <View style={styles.heading}>
                <View style={styles.tile}>
                  <Icon name="store" size={18} color={brand.green700} />
                </View>
                <View style={styles.copy}>
                  <Text variant="cardTitle" color={semantic.text}>
                    {productCompare}
                  </Text>
                  <Text variant="caption" color={semantic.textMuted}>
                    {`${productBestPrice} ${rupeeAmount(price.selling)}`}
                  </Text>
                </View>
              </View>
              {shown.map((offer) => (
                <OfferRow
                  key={offer.pharmacyId}
                  offer={offer}
                  best={offer.pharmacyId === best.pharmacyId}
                />
              ))}
              {hiddenOfferCount(detail.offers.length) > 0 && !expanded ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showAllPharmacies(detail.offers.length)}
                  onPress={() => setExpanded(true)}
                  style={styles.more}
                >
                  <Text variant="captionStrong" color={brand.green}>
                    {showAllPharmacies(detail.offers.length)}
                  </Text>
                  <Icon name="chev-d" size={14} color={brand.green} />
                </Pressable>
              ) : null}
              <Text variant="caption" color={semantic.textMuted}>
                {productPriceNote}
              </Text>
            </View>
          ) : null}
          <View style={styles.tabs}>
            {productTabs.map((item) => (
              <Pressable
                key={item}
                accessibilityRole="tab"
                accessibilityLabel={productTabLabel[item]}
                accessibilityState={{ selected: tab === item }}
                onPress={() => setTab(item)}
                style={styles.tab}
              >
                <Text
                  variant="captionStrong"
                  color={tab === item ? brand.forest : semantic.textMuted}
                >
                  {productTabLabel[item]}
                </Text>
                <View style={[styles.indicator, tab === item ? styles.indicatorOn : null]} />
              </Pressable>
            ))}
          </View>
          {tab === 'faqs' ? (
            <Questions questions={detail.questions} />
          ) : (
            <Lines lines={tabLines(detail, tab)} />
          )}
          {tab === 'overview' ? (
            <View style={styles.card}>
              <View style={styles.heading}>
                <View style={styles.tile}>
                  <Icon name="rx-doc" size={18} color={brand.green700} />
                </View>
                <Text variant="cardTitle" color={semantic.text}>
                  {productDetails}
                </Text>
              </View>
              {detailRows(detail).map((row, index) => (
                <View key={row.label}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <DetailLine row={row} />
                </View>
              ))}
            </View>
          ) : null}
          {best !== null ? <SoldBy offer={best} /> : null}
          {detail.similar.length > 0 ? (
            <View style={styles.rail}>
              <Text variant="cardTitle" color={semantic.text}>
                {productSimilarLead}
                <Text variant="cardTitle" color={brand.green}>
                  {productSimilarAccent}
                </Text>
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.railRow}
              >
                {detail.similar.map((hit) => (
                  <SimilarCard
                    key={hit.productId}
                    hit={hit}
                    qty={basket[hit.productId] ?? 0}
                    onOpen={() => navigation.navigate('Product', { productId: hit.productId })}
                    onQty={(next) => void setQty(hit.productId, next)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}
          <Text variant="bodySmall" color={semantic.textMuted} style={styles.disclaimer}>
            {productDisclaimer}
          </Text>
        </View>
      </ScrollView>
      <View style={[styles.chrome, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        {notice === null ? null : (
          <Text variant="caption" color={semantic.danger}>
            {notice}
          </Text>
        )}
        <View style={styles.bar}>
          <View style={styles.barCopy}>
            <Text variant="captionStrong" color={brand.green700}>
              {best !== null ? productBestPrice : productPriceCaption}
            </Text>
            {best !== null ? (
              <Text variant="caption" color={semantic.textMuted} numberOfLines={1}>
                {best.pharmacyName}
              </Text>
            ) : null}
            <View style={styles.barPrice}>
              <Text variant="storeNavTitle" color={semantic.text}>
                {rupeeAmount(price.selling)}
              </Text>
              {price.marked !== null ? (
                <Text variant="caption" color={semantic.textFaint} style={styles.struck}>
                  {rupeeAmount(price.marked)}
                </Text>
              ) : null}
            </View>
            {price.marked !== null ? (
              <Text variant="captionStrong" color={brand.green700}>
                {saveLabel(price.marked - price.selling)}
              </Text>
            ) : null}
          </View>
          {qty > 0 ? (
            <QuantityStepper
              value={qty}
              min={0}
              max={99}
              onChange={(next) => void setQty(detail.productId, next)}
            />
          ) : (
            <Button
              label={productAddToCart}
              tone="forest"
              size="large"
              onPress={() => void setQty(detail.productId, 1)}
            />
          )}
        </View>
      </View>
    </View>
  );
}

function shareProduct(name: string) {
  void Share.share({ message: name });
}

function RoundButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: 'arrow-left' | 'share';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.round}
    >
      <Icon name={icon} size={18} color={semantic.text} />
    </Pressable>
  );
}

function Photos({ detail }: { detail: ProductDetail }) {
  const { width } = useWindowDimensions();
  if (detail.images.length === 0) {
    return (
      <View style={styles.fallback}>
        <Icon name="pill" size={48} color={brand.green} />
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      pagingEnabled
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      style={styles.gallery}
    >
      {detail.images.map((uri, index) => (
        <Image
          key={uri}
          accessibilityLabel={photoLabel(detail.name, index, detail.images.length)}
          source={{ uri }}
          style={[styles.photo, { width }]}
          resizeMode="contain"
        />
      ))}
    </ScrollView>
  );
}

function OfferRow({ offer, best }: { offer: ProductOffer; best: boolean }) {
  const marked = offerMarked(offer);
  const discount = offerDiscount(offer);
  const hours = hoursLabel(offer);
  return (
    <View style={[styles.offer, best ? styles.offerBest : null]}>
      <View style={[styles.avatar, best ? styles.avatarOn : styles.avatarOff]}>
        <Text variant="tag" color={best ? brand.gold : brand.forest}>
          {pharmacyInitials(offer.pharmacyName)}
        </Text>
      </View>
      <View style={styles.offerCopy}>
        {best ? (
          <Text variant="tag" color={brand.green700}>
            {productBestPrice}
          </Text>
        ) : null}
        <Text variant="captionStrong" color={semantic.text}>
          {offer.pharmacyName}
        </Text>
        <Text variant="caption" color={semantic.textMuted}>
          {formatKm(offer.distanceKm)}
        </Text>
        <Text
          variant="caption"
          color={offer.deliveryCharge.amount === '0.00' ? brand.green700 : semantic.textMuted}
        >
          {deliveryFeeLabel(offer.deliveryCharge.amount)}
        </Text>
        {hours !== null ? (
          <Text variant="caption" color={semantic.textMuted}>
            {hours}
          </Text>
        ) : null}
      </View>
      <View style={styles.offerPrice}>
        <Text variant="price" color={semantic.text}>
          {rupeeAmount(offerSelling(offer))}
        </Text>
        {marked !== null ? (
          <Text variant="caption" color={semantic.textFaint} style={styles.struck}>
            {rupeeAmount(marked)}
          </Text>
        ) : null}
        {discount !== null ? (
          <Text variant="tag" color={brand.green700}>
            {offLabel(discount)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Lines({ lines }: { lines: string[] }) {
  if (lines.length === 0) {
    return (
      <Text variant="bodySmall" color={semantic.textMuted}>
        {productEmpty}
      </Text>
    );
  }
  return (
    <View style={styles.copy}>
      {lines.map((line) => (
        <Text key={line} variant="caption" color={semantic.textSecondary}>
          {line}
        </Text>
      ))}
    </View>
  );
}

function Questions({ questions }: { questions: ProductQuestion[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (questions.length === 0) {
    return (
      <Text variant="caption" color={semantic.textMuted}>
        {productEmpty}
      </Text>
    );
  }
  return (
    <View>
      {questions.map((item, index) => {
        const expanded = open === index;
        return (
          <View key={`${index}-${item.question}`}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.question}
              accessibilityState={{ expanded }}
              onPress={() => setOpen(expanded ? null : index)}
              style={styles.question}
            >
              <Text variant="captionStrong" color={semantic.text} style={styles.questionCopy}>
                {item.question}
              </Text>
              <Icon name={expanded ? 'chev-d' : 'chev-r'} size={14} color={semantic.textMuted} />
            </Pressable>
            {expanded ? (
              <Text variant="caption" color={semantic.textSecondary} style={styles.answer}>
                {item.answer}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function DetailLine({ row }: { row: DetailRow }) {
  return (
    <View style={styles.row}>
      <Text variant="caption" color={semantic.textMuted} style={styles.rowLabel}>
        {row.label}
      </Text>
      <Text variant="captionStrong" color={semantic.text} style={styles.rowValue}>
        {row.value}
      </Text>
    </View>
  );
}

function SoldBy({ offer }: { offer: ProductOffer }) {
  const hours = hoursLabel(offer);
  const licence = licenceLabel(offer.licenceNumber);
  const pharmacist = pharmacistLabel(offer.pharmacistName);
  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <View style={styles.tile}>
          <Icon name="store" size={18} color={brand.green700} />
        </View>
        <Text variant="cardTitle" color={semantic.text}>
          {productSoldBy}
        </Text>
      </View>
      <View style={styles.sold}>
        <View style={styles.soldName}>
          <View style={styles.miniAvatar}>
            <Text variant="tag" color={brand.gold}>
              {pharmacyInitials(offer.pharmacyName)}
            </Text>
          </View>
          <Text variant="bodyLargeEmphasized" color={semantic.text}>
            {offer.pharmacyName}
          </Text>
          <Icon name="shield" size={14} color={brand.green700} />
        </View>
        {licence !== null ? (
          <Text variant="bodySmallMedium" color={brand.green700}>
            {licence}
          </Text>
        ) : null}
        {pharmacist !== null ? (
          <Text variant="bodySmallMedium" color={semantic.textSecondary}>
            {pharmacist}
          </Text>
        ) : null}
        {offer.city !== null ? (
          <Text variant="bodySmallMedium" color={semantic.textMuted}>
            {offer.city}
          </Text>
        ) : null}
        {hours !== null ? (
          <Text variant="bodySmallMedium" color={semantic.textMuted}>
            {hours}
          </Text>
        ) : null}
      </View>
      <Text variant="bodySmall" color={semantic.textMuted}>
        {productSoldNote}
      </Text>
    </View>
  );
}

function SimilarCard({
  hit,
  qty,
  onOpen,
  onQty,
}: {
  hit: CatalogHit;
  qty: number;
  onOpen: () => void;
  onQty: (qty: number) => void;
}) {
  const price = sellingPrice(hit);
  const marked = markedPrice(hit);
  const discount = discountPercent(hit);
  return (
    <View style={styles.mini}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openProductLabel(hit.name)}
        onPress={onOpen}
        style={styles.miniBody}
      >
        <View style={styles.miniArt}>
          {hit.image !== null ? (
            <Image source={{ uri: hit.image }} style={styles.miniPhoto} resizeMode="contain" />
          ) : (
            <Icon name="pill" size={28} color={brand.green} />
          )}
          {discount !== null ? (
            <View style={styles.miniOff}>
              <Text variant="tag" color={brand.forest}>
                {offLabel(discount)}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.miniCopy}>
          {hit.pack !== null ? (
            <Text variant="tileLabel" color={semantic.textMuted} numberOfLines={1}>
              {hit.pack}
            </Text>
          ) : null}
          <Text variant="resultName" color={semantic.text} numberOfLines={2}>
            {hit.name}
          </Text>
          <View style={styles.miniPrice}>
            <Text variant="bodyLargeEmphasized" color={semantic.text}>
              {rupeeAmount(price)}
            </Text>
            {marked !== null ? (
              <Text variant="bodySmall" color={semantic.textMuted} style={styles.struck}>
                {rupeeAmount(marked)}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
      <CartQtyControl name={hit.name} qty={qty} addStyle={styles.add} onChange={onQty} />
    </View>
  );
}
