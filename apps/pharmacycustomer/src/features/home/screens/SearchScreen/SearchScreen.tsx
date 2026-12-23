import { memo, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Gradient, Icon, Sheet, Spinner, Text } from '@medmate/base-components';
import { brand, fontFamily, fontWeight, radii, semantic, spacing, status } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch } from '../../../../hooks/use-store';
import { searchMedicines } from '../../../care/store/care.slice';
import type { CatalogHit } from '../../../care/types/care';
import { CartQtyControl } from '../../components/CartQtyControl';
import { savePharmacyLine } from '../../store/home.slice';
import {
  allFilterLabel,
  discountLabel,
  noResultsBody,
  noResultsTitle,
  popularAccent,
  popularLead,
  popularSearches,
  rupeeAmount,
  searchBack,
  searchClear,
  searchCompareNote,
  searchCountTail,
  searchFailed,
  searchFieldLabel,
  searchFilterCount,
  searchFilterDeal,
  searchFilterOtc,
  searchFilterRx,
  searchFooterLead,
  searchFooterOr,
  searchFooterStop,
  searchFooterUpload,
  searchIdleBody,
  searchIdleTitle,
  searchLoading,
  searchRequest,
  searchResultsLead,
  searchResultsTail,
  searchRxMark,
  searchRxNote,
  searchSort,
  searchSortDiscount,
  searchSortName,
  searchSortPriceAsc,
  searchSortPriceDesc,
  searchSortRelevance,
  searchSortTitle,
  searchSuggestions,
  searchUpload,
  showMoreLabel,
} from '../../utils/copy';
import { openProductLabel, openProductPhotoLabel } from '../../utils/product';
import {
  discountPercent,
  filterCounts,
  filterHits,
  markedPrice,
  productDetail,
  sellingPrice,
  sortHits,
  type SearchFilter,
  type SearchSort,
} from '../../utils/search';
import { failureNotice } from '../../utils/shelf';
import { searchScreenStyles as styles } from './SearchScreen.styles';

type SearchParams = DashboardStackParamList['Search'];
type SearchStatus = 'idle' | 'loading' | 'ready' | 'failed';

const firstPage = 5;
const pageStep = 20;
export const searchPauseMs = 300;

const sortOrder: SearchSort[] = ['relevance', 'name', 'priceAsc', 'priceDesc', 'discount'];

const sortLabels: Record<SearchSort, string> = {
  relevance: searchSortRelevance,
  name: searchSortName,
  priceAsc: searchSortPriceAsc,
  priceDesc: searchSortPriceDesc,
  discount: searchSortDiscount,
};

export function initialQuery(params: SearchParams): string {
  if (params === undefined || params.query === undefined) return '';
  return params.query;
}

export function searchPhase(
  query: string,
  status: SearchStatus,
  count: number,
): 'prompt' | 'loading' | 'failed' | 'empty' | 'ready' {
  if (query.trim().length < 2) return 'prompt';
  if (status === 'idle' || status === 'loading') return 'loading';
  if (status === 'failed') return 'failed';
  if (count === 0) return 'empty';
  return 'ready';
}

export function SearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Search'>>();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState(initialQuery(route.params));
  const [fieldKey, setFieldKey] = useState(0);
  const [hits, setHits] = useState<CatalogHit[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [sort, setSort] = useState<SearchSort>('relevance');
  const [sortOpen, setSortOpen] = useState(false);
  const [limit, setLimit] = useState(firstPage);
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const trimmed = query.trim();
  const live = searchPhase(query, status, hits.length);
  const frame = useRef({ phase: live, query: trimmed });
  if (live !== 'loading') frame.current = { phase: live, query: trimmed };
  const shown =
    live === 'loading' && frame.current.phase !== 'loading' ? frame.current.phase : live;
  const shownQuery =
    live === 'loading' && frame.current.phase !== 'loading' ? frame.current.query : trimmed;
  const counts = filterCounts(hits);
  const ordered = sortHits(filterHits(hits, filter), sort);
  const visible = ordered.slice(0, limit);
  const filters = searchFilters(hits.length, counts);

  useEffect(() => {
    const next = query.trim();
    if (next.length < 2) {
      setHits([]);
      setStatus('idle');
      setFilter('all');
      setSort('relevance');
      setSortOpen(false);
      setLimit(firstPage);
      return;
    }
    let active = true;
    setStatus('loading');
    void dispatch(searchMedicines(next)).then((result) => {
      if (!active) return;
      setFilter('all');
      setSort('relevance');
      setSortOpen(false);
      setLimit(firstPage);
      if (searchMedicines.fulfilled.match(result)) {
        setHits(result.payload);
        setStatus('ready');
      } else {
        setHits([]);
        setStatus('failed');
      }
    });
    return () => {
      active = false;
    };
  }, [dispatch, query]);

  function selectTerm(term: string) {
    setQuery(term);
    setFieldKey((current) => current + 1);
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
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.searchRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchBack}
            onPress={() => navigation.goBack()}
            style={styles.back}
          >
            <Icon name="arrow-left" size={24} color={semantic.textOnBrand} />
          </Pressable>
          <SearchField key={fieldKey} initial={query} onCommit={setQuery} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchUpload}
            onPress={() => navigation.navigate('Prescriptions')}
            style={styles.upload}
          >
            <Icon name="rx-up" size={20} color={semantic.textOnGold} />
          </Pressable>
        </View>
        <View style={styles.filterSlot}>
          {shown === 'ready' ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filters}
            >
              {filters.map((item) => (
                <FilterChip
                  key={item.id}
                  label={item.label}
                  selected={filter === item.id}
                  onPress={() => {
                    setFilter(item.id);
                    setLimit(firstPage);
                  }}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.giant }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.stage}>
          {notice === null ? null : (
            <Text variant="caption" color={semantic.danger}>
              {notice}
            </Text>
          )}
          {shown === 'prompt' ? <Prompt onPick={selectTerm} /> : null}
          {shown === 'loading' ? (
            <View style={styles.loadingHold}>
              <Spinner label={searchLoading} />
            </View>
          ) : null}
          {shown === 'failed' ? <Text variant="body">{searchFailed}</Text> : null}
          {shown === 'empty' ? (
            <EmptyState
              query={shownQuery}
              onPick={selectTerm}
              onRequest={() => navigation.navigate('MedicineRequests')}
              onUpload={() => navigation.navigate('UploadPrescription')}
            />
          ) : null}
          {shown === 'ready' ? (
            <Results
              query={shownQuery}
              hits={visible}
              total={ordered.length}
              sort={sort}
              showRx={ordered.some((hit) => hit.rxRequired)}
              onSort={() => setSortOpen(true)}
              onMore={
                visible.length < ordered.length
                  ? () => setLimit((current) => current + pageStep)
                  : null
              }
              onOpen={(productId) => navigation.navigate('Product', { productId })}
              qtyOf={(productId) => basket[productId] ?? 0}
              onQty={(productId, qty) => void setQty(productId, qty)}
              onRequest={() => navigation.navigate('MedicineRequests')}
              onUpload={() => navigation.navigate('UploadPrescription')}
            />
          ) : null}
          {live === 'loading' && shown !== 'loading' ? (
            <View pointerEvents="none" style={styles.loadingOverlay}>
              <Spinner label={searchLoading} />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <Sheet visible={sortOpen} title={searchSortTitle} onClose={() => setSortOpen(false)}>
        <View style={styles.sortList}>
          {sortOrder.map((id) => (
            <SortOption
              key={id}
              label={sortLabels[id]}
              selected={sort === id}
              onPress={() => {
                setSort(id);
                setLimit(firstPage);
                setSortOpen(false);
              }}
            />
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const SearchField = memo(function SearchField({
  initial,
  onCommit,
}: {
  initial: string;
  onCommit: (value: string) => void;
}) {
  const [text, setText] = useState(initial);
  const committed = useRef(initial);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  useEffect(() => {
    if (text === committed.current) return;
    const handle = setTimeout(() => {
      committed.current = text;
      onCommitRef.current(text);
    }, searchPauseMs);
    return () => clearTimeout(handle);
  }, [text]);

  function commitNow(next: string) {
    committed.current = next;
    setText(next);
    onCommitRef.current(next);
  }

  return (
    <View style={styles.search}>
      <Icon name="search" size={24} color={semantic.textMuted} />
      <TextInput
        accessibilityLabel={searchFieldLabel}
        placeholder={searchFieldLabel}
        placeholderTextColor={semantic.textMuted}
        value={text}
        onChangeText={setText}
        autoCorrect={false}
        autoFocus
        style={[styles.searchInput, { fontFamily: fontFamily[fontWeight.regular] }]}
      />
      {text.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={searchClear}
          onPress={() => commitNow('')}
          style={styles.clear}
        >
          <Icon name="x" size={20} color={semantic.text} />
        </Pressable>
      ) : null}
    </View>
  );
});

function searchFilters(
  total: number,
  counts: { otc: number; rx: number; deal: number },
): { id: SearchFilter; label: string }[] {
  const options: { id: SearchFilter; label: string }[] = [
    { id: 'all', label: allFilterLabel(total) },
  ];
  if (counts.otc > 0)
    options.push({ id: 'otc', label: searchFilterCount(searchFilterOtc, counts.otc) });
  if (counts.rx > 0)
    options.push({ id: 'rx', label: searchFilterCount(searchFilterRx, counts.rx) });
  if (counts.deal > 0)
    options.push({ id: 'deal', label: searchFilterCount(searchFilterDeal, counts.deal) });
  return options;
}

function FilterChip({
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
      style={[styles.headerChip, selected ? styles.headerChipOn : styles.headerChipOff]}
    >
      {selected ? null : <View pointerEvents="none" style={styles.headerGlass} />}
      {selected ? <Icon name="check" size={18} color={semantic.textOnGold} /> : null}
      <Text variant="labelLarge" color={selected ? semantic.textOnGold : semantic.textOnBrand}>
        {label}
      </Text>
    </Pressable>
  );
}

function TermChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.chip, styles.chipOff]}
    >
      <Text variant="labelLarge" color={semantic.textSecondary}>
        {label}
      </Text>
    </Pressable>
  );
}

function pickTerm(onPick: (term: string) => void, term: string): () => void {
  return () => onPick(term);
}

function Prompt({ onPick }: { onPick: (term: string) => void }) {
  return (
    <View style={styles.stack}>
      <View style={styles.idle}>
        <Gradient token="art" radius={radii.circle} style={styles.art}>
          <Icon name="search" size={40} color={brand.green} />
        </Gradient>
        <Text variant="titleLarge" color={semantic.text} style={styles.emptyTitle}>
          {searchIdleTitle}
        </Text>
        <Text variant="bodySmall" color={semantic.textMuted} style={styles.emptyBody}>
          {searchIdleBody}
        </Text>
      </View>
      <View style={styles.suggestCard}>
        <Text variant="titleMedium" style={styles.suggestTitle}>
          {popularLead}
          <Text variant="titleMedium" color={brand.green}>
            {popularAccent}
          </Text>
        </Text>
        {popularSearches.map((term, index) => (
          <View key={term}>
            {index > 0 ? <View style={styles.suggestRule} /> : null}
            <Suggestion label={term} onPress={pickTerm(onPick, term)} />
          </View>
        ))}
      </View>
    </View>
  );
}

function Suggestion({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.suggest}
    >
      <Icon name="search" size={18} color={semantic.textMuted} />
      <Text variant="bodyLarge" color={semantic.text} style={styles.suggestCopy}>
        {label}
      </Text>
      <Icon name="chev-r" size={16} color={semantic.textFaint} />
    </Pressable>
  );
}

function Popular({ onPick }: { onPick: (term: string) => void }) {
  return (
    <View style={styles.stack}>
      <Text variant="titleMedium">
        {popularLead}
        <Text variant="titleMedium" color={brand.green}>
          {popularAccent}
        </Text>
      </Text>
      <View style={styles.popular}>
        {popularSearches.map((term) => (
          <TermChip key={term} label={term} onPress={pickTerm(onPick, term)} />
        ))}
      </View>
    </View>
  );
}

function EmptyState({
  query,
  onPick,
  onRequest,
  onUpload,
}: {
  query: string;
  onPick: (term: string) => void;
  onRequest: () => void;
  onUpload: () => void;
}) {
  return (
    <View style={styles.stack}>
      <View style={styles.empty}>
        <Gradient token="art" radius={radii.circle} style={styles.art}>
          <Icon name="search" size={40} color={brand.green} />
        </Gradient>
        <Text variant="titleLarge" color={semantic.text} style={styles.emptyTitle}>
          {noResultsTitle(query)}
        </Text>
        <Text variant="bodySmall" color={semantic.textMuted} style={styles.emptyBody}>
          {noResultsBody}
        </Text>
        <View style={styles.suggestions}>
          {searchSuggestions.map((term) => (
            <TermChip key={term} label={term} onPress={pickTerm(onPick, term)} />
          ))}
        </View>
        <Button
          label={searchRequest}
          tone="filled"
          size="large"
          icon="search"
          onPress={onRequest}
          style={styles.action}
        />
        <Button
          label={searchUpload}
          tone="outline"
          size="large"
          icon="rx-up"
          onPress={onUpload}
          style={styles.action}
        />
      </View>
      <Popular onPick={onPick} />
    </View>
  );
}

function Results({
  query,
  hits,
  total,
  sort,
  showRx,
  onSort,
  onMore,
  onOpen,
  qtyOf,
  onQty,
  onRequest,
  onUpload,
}: {
  query: string;
  hits: CatalogHit[];
  total: number;
  sort: SearchSort;
  showRx: boolean;
  onSort: () => void;
  onMore: (() => void) | null;
  onOpen: (productId: string) => void;
  qtyOf: (productId: string) => number;
  onQty: (productId: string, qty: number) => void;
  onRequest: () => void;
  onUpload: () => void;
}) {
  const sortLabel = sortLabels[sort];
  return (
    <View style={styles.stack}>
      <Text variant="bodySmall" color={semantic.textMuted}>
        {searchResultsLead}
        <Text
          variant="bodySmall"
          color={semantic.text}
          style={{ fontFamily: fontFamily[fontWeight.bold] }}
        >
          {query}
        </Text>
        {searchResultsTail}
      </Text>
      <View style={styles.note}>
        <Icon name="flask" size={16} color={brand.green700} />
        <Text variant="bodySmall" color={brand.green700} style={styles.noteCopy}>
          {searchCompareNote}
        </Text>
      </View>
      <View style={styles.meta}>
        <Text variant="bodySmall" color={semantic.textMuted} style={styles.metaCopy}>
          <Text
            variant="bodySmall"
            color={semantic.text}
            style={{ fontFamily: fontFamily[fontWeight.bold] }}
          >
            {String(total)}
          </Text>
          {searchCountTail}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={searchSort}
          onPress={onSort}
          style={[styles.sort, sort !== 'relevance' ? styles.sortOn : null]}
        >
          <Icon name="refill" size={14} color={semantic.textSecondary} />
          <Text variant="labelMedium" color={semantic.textSecondary}>
            {sortLabel}
          </Text>
          <Icon name="chev-d" size={14} color={semantic.textSecondary} />
        </Pressable>
      </View>
      {showRx ? (
        <View style={styles.rxRow}>
          <View style={styles.rxTag}>
            <Text variant="tag" color={status.red}>
              {searchRxMark}
            </Text>
          </View>
          <Text variant="bodySmallMedium" color={semantic.textSecondary} style={styles.rxCopy}>
            {searchRxNote}
          </Text>
        </View>
      ) : null}
      <View style={styles.card}>
        {hits.map((hit, index) => (
          <View key={hit.productId}>
            {index > 0 ? <View style={styles.divider} /> : null}
            <ProductLine
              hit={hit}
              qty={qtyOf(hit.productId)}
              onOpen={() => onOpen(hit.productId)}
              onQty={(qty) => onQty(hit.productId, qty)}
            />
          </View>
        ))}
      </View>
      {onMore ? (
        <View style={styles.moreWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showMoreLabel(total, hits.length)}
            onPress={onMore}
            style={styles.more}
          >
            <Text variant="labelMedium" color={semantic.textSecondary}>
              {showMoreLabel(total, hits.length)}
            </Text>
            <Icon name="chev-d" size={14} color={semantic.textSecondary} />
          </Pressable>
        </View>
      ) : null}
      <Text variant="bodySmall" color={semantic.textMuted} style={styles.footer}>
        {searchFooterLead}
        <Text variant="bodySmall" color={brand.green} onPress={onRequest}>
          {searchRequest}
        </Text>
        {searchFooterOr}
        <Text variant="bodySmall" color={brand.green} onPress={onUpload}>
          {searchFooterUpload}
        </Text>
        {searchFooterStop}
      </Text>
    </View>
  );
}

function SortOption({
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
      style={[styles.sortOption, selected ? styles.sortOptionOn : null]}
    >
      <Text variant="bodyLarge" color={semantic.text} style={styles.suggestCopy}>
        {label}
      </Text>
      {selected ? <Icon name="check" size={18} color={brand.green} /> : null}
    </Pressable>
  );
}

function ProductLine({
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
  const discount = discountPercent(hit);
  const marked = markedPrice(hit);
  const detail = productDetail(hit);
  return (
    <View style={styles.line}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openProductLabel(hit.name)}
        onPress={onOpen}
        style={styles.copy}
      >
        <Text variant="bodyLargeEmphasized" color={semantic.text}>
          {hit.name}
        </Text>
        {detail !== null ? (
          <Text variant="bodySmall" color={semantic.textMuted} numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
        <View style={styles.priceRow}>
          <Text variant="bodySmallMedium" color={semantic.text}>
            {rupeeAmount(price)}
          </Text>
          {marked !== null ? (
            <Text variant="bodySmall" color={semantic.textMuted} style={styles.struck}>
              {rupeeAmount(marked)}
            </Text>
          ) : null}
          {discount !== null ? (
            <Text variant="labelMedium" color={semantic.savings}>
              {discountLabel(discount)}
            </Text>
          ) : null}
          {hit.rxRequired ? (
            <View style={styles.rxTag}>
              <Text variant="tag" color={status.red}>
                {searchRxMark}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      <View style={styles.media}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={openProductPhotoLabel(hit.name)}
          onPress={onOpen}
        >
          <ProductPhoto hit={hit} />
        </Pressable>
        <CartQtyControl name={hit.name} qty={qty} addStyle={styles.add} onChange={onQty} />
      </View>
    </View>
  );
}

function ProductPhoto({ hit }: { hit: CatalogHit }) {
  if (hit.image === null) {
    return (
      <View style={[styles.photo, styles.photoFallback]}>
        <Icon name="pill" size={28} color={brand.green} />
      </View>
    );
  }
  return <Image accessible={false} source={{ uri: hit.image }} style={styles.photo} />;
}
