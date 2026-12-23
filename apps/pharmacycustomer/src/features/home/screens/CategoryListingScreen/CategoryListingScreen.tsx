import { useEffect, useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, SectionHeader, Spinner, Text, useTheme } from '@medmate/base-components';
import { brand, mint, radii, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { browseCatalog } from '../../../care/store/care.slice';
import type { CatalogHit } from '../../../care/types/care';
import { Chip } from '../../../../shared/components/Chip/Chip';
import {
  HeaderButton,
  ScreenHeader,
} from '../../../../shared/components/ScreenHeader/ScreenHeader';
import {
  selectHomePharmacies,
  selectHomeSections,
} from '../../../../store/selectors/home.selectors';
import { ProductCard, ProductPhoto } from '../../components/ProductCard';
import { savePharmacyLine } from '../../store/home.slice';
import {
  categoryCatalogLine,
  categoryNote,
  categoryDisclaimer,
  categoryEmpty,
  categoryEyebrow,
  categoryHome,
  categoryLoading,
  categoryMoreLabel,
  categoryPrescriptionLine,
  categoryRecommended,
  otherStoresLabel,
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
  productCardWidth,
  type CategorySort,
} from '../../utils/listing';
import { fastestOpenMinutes, onlinePharmacies } from '../../utils/pharmacies';
import { hitFacts } from '../../utils/search';
import { failureNotice } from '../../utils/shelf';
import { useCategoryListingStyles } from './CategoryListingScreen.styles';
import { CartBar } from '../../components/CartBar';
import { selectBasket } from '../../../../store/selectors';

type ListingStatus = 'loading' | 'ready' | 'failed';

export function CategoryListingScreen() {
  const styles = useCategoryListingStyles();
  const { semantic } = useTheme();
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
  const basket = useAppSelector(selectBasket);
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
  const minutes = fastestOpenMinutes(onlinePharmacies(useAppSelector(selectHomePharmacies)));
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
    setNotice(null);
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        backLabel={categoryHome}
        onBack={() => navigation.goBack()}
        action={
          <HeaderButton
            icon="search"
            label={searchScreenTitle}
            onPress={() => navigation.navigate('Search')}
          />
        }
      >
        <View style={styles.hero}>
          <View style={styles.titles}>
            <Text variant="sectionEyebrow" color={brand.gold}>
              {categoryEyebrow}
            </Text>
            <Text variant="categoryTitle" color={semantic.textOnBrand} numberOfLines={2}>
              {category}
            </Text>
            {status === 'ready' ? (
              <>
                <Text variant="bodySmallMedium" color={mint[100]}>
                  {categoryCatalogLine(total, facts.brands)}
                </Text>
                <Text variant="bodySmallMedium" color={mint[100]}>
                  {categoryPrescriptionLine(facts.withoutPrescription, facts.needsPrescription)}
                </Text>
              </>
            ) : null}
            <View style={styles.checkout}>
              <Icon name="zap" size={14} color={brand.gold} />
              <Text variant="captionStrong" color={semantic.textOnBrand} style={styles.noteCopy}>
                {categoryNote(minutes)}
              </Text>
            </View>
          </View>
          {art !== null ? (
            <ProductPhoto image={art} radius={radii.xl} style={styles.preview} />
          ) : null}
        </View>
      </ScreenHeader>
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
            style={styles.filterScroller}
            contentContainerStyle={styles.filters}
          >
            <Chip
              label={categoryRecommended}
              selected={sort === 'recommended'}
              onPress={() => setSort('recommended')}
            />
            <Chip
              label={searchSortPriceAsc}
              selected={sort === 'priceAsc'}
              onPress={() => setSort('priceAsc')}
            />
            <Chip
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
                product={hitFacts(hit)}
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
          <View style={styles.others}>
            <SectionHeader title={otherStoresLabel} />
            <View style={styles.stores}>
              {stores.map((name) => (
                <Chip
                  key={name}
                  label={name}
                  onPress={() => navigation.setParams({ category: name })}
                />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <CartBar
        inset={insets.bottom}
        onOpen={() => navigation.navigate('Cart', undefined, { pop: true })}
      />
    </View>
  );
}
