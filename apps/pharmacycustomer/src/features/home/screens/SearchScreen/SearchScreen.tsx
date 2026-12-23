import { memo, useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Gradient,
  Icon,
  SectionHeader,
  Sheet,
  Spinner,
  Text,
  useTheme,
  Pressable,
} from '@medmate/base-components';
import { fontFamily, fontWeight, radii, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { searchMedicines } from '../../../care/store/care.slice';
import type { CatalogHit } from '../../../care/types/care';
import { Chip } from '../../../../shared/components/Chip/Chip';
import { ScreenHeader } from '../../../../shared/components/ScreenHeader/ScreenHeader';
import { ProductRow, RxTag } from '../../components/ProductCard';
import { savePharmacyLine } from '../../store/home.slice';
import {
  allFilterLabel,
  noResultsBody,
  noResultsTitle,
  popularAccent,
  popularLead,
  popularSearches,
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
import {
  filterCounts,
  filterHits,
  hitFacts,
  sortHits,
  type SearchFilter,
  type SearchSort,
} from '../../utils/search';
import { failureNotice } from '../../utils/shelf';
import { useSearchScreenStyles } from './SearchScreen.styles';
import { CartBar } from '../../components/CartBar';
import { selectBasket } from '../../../../store/selectors';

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
  const styles = useSearchScreenStyles();
  const { semantic } = useTheme();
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
  const basket = useAppSelector(selectBasket);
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
    setNotice(null);
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title={<SearchField key={fieldKey} initial={query} onCommit={setQuery} />}
        backLabel={searchBack}
        onBack={() => navigation.goBack()}
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchUpload}
            onPress={() => navigation.navigate('Prescriptions')}
            style={styles.upload}
          >
            <Icon name="rx-up" size={20} color={semantic.textOnGold} />
          </Pressable>
        }
      >
        {shown === 'ready' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            {filters.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                selected={filter === item.id}
                onBrand
                onPress={() => {
                  setFilter(item.id);
                  setLimit(firstPage);
                }}
              />
            ))}
          </ScrollView>
        ) : null}
      </ScreenHeader>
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
      <CartBar
        inset={insets.bottom}
        onOpen={() => navigation.navigate('Cart', undefined, { pop: true })}
      />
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
  const styles = useSearchScreenStyles();
  const { semantic } = useTheme();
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

function pickTerm(onPick: (term: string) => void, term: string): () => void {
  return () => onPick(term);
}

function Prompt({ onPick }: { onPick: (term: string) => void }) {
  const styles = useSearchScreenStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.stack}>
      <Popular onPick={onPick} />
      <View style={styles.idle}>
        <Gradient token="art" radius={radii.circle} style={styles.art}>
          <Icon name="search" size={40} color={semantic.textAccent} />
        </Gradient>
        <Text variant="sectionTitle" color={semantic.text} style={styles.emptyTitle}>
          {searchIdleTitle}
        </Text>
        <Text variant="bodySmall" color={semantic.textMuted} style={styles.emptyBody}>
          {searchIdleBody}
        </Text>
      </View>
    </View>
  );
}

function Popular({ onPick }: { onPick: (term: string) => void }) {
  const styles = useSearchScreenStyles();
  return (
    <View style={styles.stack}>
      <SectionHeader title={popularLead} accent={popularAccent} />
      <View style={styles.popular}>
        {popularSearches.map((term) => (
          <Chip key={term} label={term} icon="search" onPress={pickTerm(onPick, term)} />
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
  const styles = useSearchScreenStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.stack}>
      <View style={styles.empty}>
        <Gradient token="art" radius={radii.circle} style={styles.art}>
          <Icon name="search" size={40} color={semantic.textAccent} />
        </Gradient>
        <Text variant="sectionTitle" color={semantic.text} style={styles.emptyTitle}>
          {noResultsTitle(query)}
        </Text>
        <Text variant="bodySmall" color={semantic.textMuted} style={styles.emptyBody}>
          {noResultsBody}
        </Text>
        <View style={styles.suggestions}>
          {searchSuggestions.map((term) => (
            <Chip key={term} label={term} onPress={pickTerm(onPick, term)} />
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
  const styles = useSearchScreenStyles();
  const { semantic } = useTheme();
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
        <Icon name="flask" size={16} color={semantic.textAccentStrong} />
        <Text variant="bodySmall" color={semantic.textAccentStrong} style={styles.noteCopy}>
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
          <RxTag />
          <Text variant="bodySmallMedium" color={semantic.textSecondary} style={styles.rxCopy}>
            {searchRxNote}
          </Text>
        </View>
      ) : null}
      <View style={styles.card}>
        {hits.map((hit, index) => (
          <View key={hit.productId}>
            {index > 0 ? <View style={styles.divider} /> : null}
            <ProductRow
              product={hitFacts(hit)}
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
        <Text variant="bodySmall" color={semantic.textAccent} onPress={onRequest}>
          {searchRequest}
        </Text>
        {searchFooterOr}
        <Text variant="bodySmall" color={semantic.textAccent} onPress={onUpload}>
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
  const styles = useSearchScreenStyles();
  const { semantic } = useTheme();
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
      {selected ? <Icon name="check" size={18} color={semantic.textAccent} /> : null}
    </Pressable>
  );
}
