import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Gradient, Icon, Spinner, Text } from '@medmate/base-components';
import { brand, gold, mint, radii, semantic, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { browseCatalog } from '../../../care/store/care.slice';
import type { CatalogHit } from '../../../care/types/care';
import { selectHomeSections } from '../../../../store/selectors/home.selectors';
import { CartQtyControl } from '../../components/CartQtyControl';
import { savePharmacyLine } from '../../store/home.slice';
import {
  categoryArrival,
  categoryCatalogLine,
  categoryCheckoutNote,
  categoryDisclaimer,
  categoryEmpty,
  categoryEyebrow,
  categoryHome,
  categoryLoading,
  categoryMoreLabel,
  categoryPrescriptionLine,
  categoryRecommended,
  offLabel,
  otherStoresLabel,
  rupeeAmount,
  searchFailed,
  searchScreenTitle,
  searchSortPriceAsc,
  searchSortPriceDesc,
  tryAgain,
} from '../../utils/copy';
import {
  catalogPageSize,
  categoryArt,
  categoryHeaderFacts,
  listingOrder,
  otherStoreNames,
  headerTop,
  productCardWidth,
  storeAccent,
  type CategorySort,
} from '../../utils/listing';
import { openProductLabel } from '../../utils/product';
import { discountPercent, markedPrice, sellingPrice } from '../../utils/search';
import { failureNotice } from '../../utils/shelf';
import { categoryListingStyles as styles } from './CategoryListingScreen.styles';

type ListingStatus = 'loading' | 'ready' | 'failed';

export function CategoryListingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'CategoryListing'>>();
  const dispatch = useAppDispatch();
  const sections = useAppSelector(selectHomeSections);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const category = route.params.category;
  const [hits, setHits] = useState<CatalogHit[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<ListingStatus>('loading');
  const [sort, setSort] = useState<CategorySort>('recommended');
  const [attempt, setAttempt] = useState(0);
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [exhausted, setExhausted] = useState(false);
  const requestId = useRef(0);
  const loadingMoreRef = useRef(false);
  const stores = otherStoreNames(sections, category);
  const ordered = listingOrder(hits, sort);
  const cardWidth = productCardWidth(width);
  const facts = categoryHeaderFacts(hits);
  const art = categoryArt(sections, category, hits);
  const remaining = Math.max(0, total - hits.length);

  useEffect(() => {
    const id = requestId.current + 1;
    requestId.current = id;
    setSort('recommended');
    setNotice(null);
    setHits([]);
    setTotal(0);
    setPage(1);
    loadingMoreRef.current = false;
    setExhausted(false);
    setStatus('loading');
    void dispatch(browseCatalog({ category, page: 1, size: catalogPageSize })).then((result) => {
      if (requestId.current !== id) return;
      if (!browseCatalog.fulfilled.match(result)) {
        setHits([]);
        setTotal(0);
        setStatus('failed');
        return;
      }
      setHits(result.payload.items);
      setTotal(result.payload.total);
      setExhausted(result.payload.items.length === 0);
      setStatus('ready');
    });
    return () => {
      requestId.current += 1;
    };
  }, [attempt, category, dispatch]);

  async function loadMore() {
    if (loadingMoreRef.current) return;
    const id = requestId.current;
    const nextPage = page + 1;
    loadingMoreRef.current = true;
    const result = await dispatch(
      browseCatalog({ category, page: nextPage, size: catalogPageSize }),
    );
    if (requestId.current !== id) return;
    loadingMoreRef.current = false;
    if (!browseCatalog.fulfilled.match(result)) {
      setNotice(failureNotice(result.payload));
      return;
    }
    const next = result.payload;
    setHits((current) => [...current, ...next.items]);
    setTotal(next.total);
    setPage(nextPage);
    setExhausted(next.items.length === 0);
    setNotice(null);
  }

  async function setQty(productId: string, qty: number) {
    const result = await dispatch(savePharmacyLine({ productId, qty }));
    if (!savePharmacyLine.fulfilled.match(result)) {
      setNotice(failureNotice(result.payload));
      return;
    }
    setBasket((current) => {
      if (qty <= 0) {
        const next = { ...current };
        delete next[productId];
        return next;
      }
      return { ...current, [productId]: qty };
    });
    setNotice(null);
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Gradient
        token="brand"
        radius={radii.huge}
        style={[
          styles.header,
          { paddingTop: headerTop(insets.top), backgroundColor: brand.green700 },
        ]}
      >
        <View style={styles.nav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={categoryHome}
            onPress={() => navigation.goBack()}
            style={styles.back}
          >
            <Icon name="arrow-left" size={22} color={semantic.textOnBrand} />
            <Text variant="bodyStrong" color={semantic.textOnBrand}>
              {categoryHome}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchScreenTitle}
            onPress={() => navigation.navigate('Search')}
            style={styles.search}
          >
            <Icon name="search" size={20} color={semantic.textOnBrand} />
          </Pressable>
        </View>
        <View style={styles.hero}>
          <View style={styles.titles}>
            <Text variant="sectionEyebrow" color={gold[300]}>
              {categoryEyebrow}
            </Text>
            <Text variant="categoryTitle" color={semantic.textOnBrand} numberOfLines={2}>
              {category}
            </Text>
            {status === 'ready' ? (
              <Text variant="bodyStrong" color={semantic.textOnBrand}>
                {categoryCatalogLine(total, facts.brands)}
              </Text>
            ) : null}
            {status === 'ready' ? (
              <Text variant="caption" color={mint[300]}>
                {categoryPrescriptionLine(facts.withoutPrescription, facts.needsPrescription)}
              </Text>
            ) : null}
            <View style={styles.checkout}>
              <Icon name="zap" size={14} color={gold[300]} />
              <Text variant="captionStrong" color={gold[200]}>
                {categoryCheckoutNote}
              </Text>
            </View>
          </View>
          {art !== null ? (
            <View style={styles.preview}>
              <Image
                accessible={false}
                resizeMode="contain"
                source={{ uri: art }}
                style={styles.previewPhoto}
              />
            </View>
          ) : null}
        </View>
      </Gradient>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
        showsVerticalScrollIndicator={false}
      >
        {notice === null ? null : (
          <Text variant="caption" color={semantic.danger}>
            {notice}
          </Text>
        )}
        {status === 'loading' ? (
          <View style={styles.status}>
            <Spinner label={categoryLoading} />
          </View>
        ) : null}
        {status === 'failed' ? (
          <View style={styles.status}>
            <Text variant="body">{searchFailed}</Text>
            <Button
              label={tryAgain}
              tone="outline"
              onPress={() => setAttempt((value) => value + 1)}
            />
          </View>
        ) : null}
        {status === 'ready' && ordered.length === 0 ? (
          <Text variant="body" color={semantic.textSecondary}>
            {categoryEmpty}
          </Text>
        ) : null}
        {status === 'ready' && ordered.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            <SortChip
              label={categoryRecommended}
              selected={sort === 'recommended'}
              onPress={() => setSort('recommended')}
            />
            <SortChip
              label={searchSortPriceAsc}
              selected={sort === 'priceAsc'}
              onPress={() => setSort('priceAsc')}
            />
            <SortChip
              label={searchSortPriceDesc}
              selected={sort === 'priceDesc'}
              onPress={() => setSort('priceDesc')}
            />
          </ScrollView>
        ) : null}
        {status === 'ready' && ordered.length > 0 ? (
          <View style={styles.grid}>
            {ordered.map((hit) => (
              <ProductCard
                key={hit.productId}
                hit={hit}
                width={cardWidth}
                qty={basket[hit.productId] ?? 0}
                onOpen={() => navigation.navigate('Product', { productId: hit.productId })}
                onQty={(qty) => void setQty(hit.productId, qty)}
              />
            ))}
          </View>
        ) : null}
        {status === 'ready' && !exhausted && remaining > 0 ? (
          <Button
            label={categoryMoreLabel(remaining)}
            tone="outline"
            onPress={() => void loadMore()}
          />
        ) : null}
        {status === 'ready' ? (
          <View style={styles.note}>
            <Icon name="info" size={16} color={semantic.textSecondary} />
            <Text variant="caption" color={semantic.textSecondary} style={styles.noteCopy}>
              {categoryDisclaimer}
            </Text>
          </View>
        ) : null}
        {stores.length > 0 ? (
          <View style={styles.status}>
            <Text variant="sectionEyebrow" color={brand.green700}>
              {otherStoresLabel}
            </Text>
            <View style={styles.stores}>
              {stores.map((name, index) => {
                const accent = storeAccent(index);
                return (
                  <Pressable
                    key={name}
                    accessibilityRole="button"
                    accessibilityLabel={name}
                    onPress={() => navigation.setParams({ category: name })}
                    style={[styles.pill, { backgroundColor: accent.bg }]}
                  >
                    <Text variant="labelMedium" color={accent.ink}>
                      {name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function SortChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}
    >
      {selected ? <Icon name="check" size={18} color={semantic.textOnBrand} /> : null}
      <Text variant="labelLarge" color={selected ? semantic.textOnBrand : semantic.textSecondary}>
        {label}
      </Text>
    </Pressable>
  );
}

function ProductCard({
  hit,
  width,
  qty,
  onOpen,
  onQty,
}: {
  hit: CatalogHit;
  width: number;
  qty: number;
  onOpen: () => void;
  onQty: (qty: number) => void;
}) {
  const price = sellingPrice(hit);
  const marked = markedPrice(hit);
  const discount = discountPercent(hit);
  return (
    <Gradient token="art" radius={radii.xl} style={[styles.card, { width }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openProductLabel(hit.name)}
        onPress={onOpen}
        style={styles.cardBody}
      >
        <View style={[styles.art, { height: width }]}>
          {hit.image !== null ? (
            <Image
              accessible={false}
              resizeMode="cover"
              source={{ uri: hit.image }}
              style={styles.photo}
            />
          ) : (
            <Icon name="pill" size={28} color={brand.green} />
          )}
          {discount !== null ? (
            <View style={styles.off}>
              <Text variant="tag" color={brand.forest}>
                {offLabel(discount)}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.info}>
          {hit.pack !== null ? (
            <Text variant="captionStrong" color={semantic.textMuted} numberOfLines={1}>
              {hit.pack}
            </Text>
          ) : null}
          <Text variant="footnoteEmphasized" color={semantic.text} numberOfLines={2}>
            {hit.name}
          </Text>
          <View style={styles.arrival}>
            <Icon name="scooter" size={12} color={brand.green700} />
            <Text variant="captionStrong" color={brand.green700}>
              {categoryArrival}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text variant="price" color={semantic.text}>
              {rupeeAmount(price)}
            </Text>
            {marked !== null ? (
              <Text variant="caption" color={semantic.textMuted} style={styles.struck}>
                {rupeeAmount(marked)}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
      <CartQtyControl name={hit.name} qty={qty} addStyle={styles.add} onChange={onQty} />
    </Gradient>
  );
}
