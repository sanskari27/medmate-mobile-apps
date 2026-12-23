import { memo, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Gradient, Icon, Spinner, Text } from '@medmate/base-components';
import {
  brand,
  fontFamily,
  fontWeight,
  gold,
  mint,
  semantic,
  spacing,
  status,
} from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { selectHomePharmacies } from '../../../../store/selectors/home.selectors';
import { pharmacyInitials, pharmacyTitle, type NearbyPharmacy } from '../../types/home';
import type { PharmacyShelf, ShelfItem, ShelfRx } from '../../types/shelf';
import { applyPharmacyCoupon, readPharmacyShelf, savePharmacyLine } from '../../store/home.slice';
import { CartQtyControl } from '../../components/CartQtyControl';
import {
  cartBarAmount,
  cartBarStore,
  cartTitle,
  closedLabel,
  deliveryFeeLabel,
  discountLabel,
  distanceLabel,
  hoursLabel,
  licenceLine,
  noDeliveryFee,
  pharmacyFallback,
  rupeeAmount,
  searchFailed,
  searchFilterOtc,
  searchFilterRx,
  searchRxMark,
  shelfPauseMs,
  storeAddressLabel,
  storeAddressLine,
  storeAllItems,
  storeBack,
  storeCategories,
  storeCouponApply,
  storeDelivery,
  storeDrugLicence,
  storeEmpty,
  storeHelp,
  storeHours,
  storeLoading,
  storeMissing,
  storeOpen,
  storePharmacist,
  storePlace,
  storePrescription,
  storeSearchLabel,
  storeShowAll,
  storeStandard,
  storeWindow,
  tryAgain,
  zeroDelivery,
} from '../../utils/copy';
import { moneyAmount } from '../../utils/search';
import {
  basketTotal,
  categoryLine,
  collectShelfCategory,
  failureNotice,
  itemTitle,
  shelfDiscount,
  shelfSections,
} from '../../utils/shelf';
import { headerTop } from '../../utils/listing';
import { openProductPhotoLabel } from '../../utils/product';
import { pharmacyScreenStyles as styles } from './PharmacyScreen.styles';

export function PharmacyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Pharmacy'>>();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const pharmacies = useAppSelector(selectHomePharmacies);
  const pharmacy = pharmacies.find((item) => item.pharmacyId === route.params.pharmacyId) ?? null;
  const [query, setQuery] = useState('');
  const [rx, setRx] = useState<ShelfRx>('all');
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [shelf, setShelf] = useState<PharmacyShelf | null>(null);
  const [coupons, setCoupons] = useState<{ id: string; code: string; title: string }[]>([]);
  const [expanded, setExpanded] = useState<Record<string, ShelfItem[]>>({});
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [shelfTop, setShelfTop] = useState(0);
  const scroll = useRef<ScrollView>(null);

  useEffect(() => {
    if (pharmacy === null) return;
    let active = true;
    setStatus('loading');
    setShelf(null);
    void dispatch(
      readPharmacyShelf({
        pharmacyId: pharmacy.pharmacyId,
        query,
        rx,
        category: null,
        page: 1,
      }),
    ).then((result) => {
      if (!active) return;
      if (!readPharmacyShelf.fulfilled.match(result)) {
        setShelf(null);
        setCoupons([]);
        setStatus('failed');
        setNotice(failureNotice(result.payload));
        return;
      }
      setShelf(result.payload.shelf);
      setCoupons(result.payload.coupons);
      setExpanded({});
      setNotice(null);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, [attempt, dispatch, pharmacy, query, rx]);

  if (pharmacy === null) {
    return (
      <View style={styles.root}>
        <StatusBar style="light" />
        <Text variant="body">{storeMissing}</Text>
        <Button label={storeBack} tone="outline" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const title = pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
  const sections = shelf === null ? [] : shelfSections(shelf, expanded);
  const known = sections.flatMap((section) => section.items);
  const total = basketTotal(known, basket);
  const delivery =
    pharmacy.deliveryCharge === null
      ? null
      : pharmacy.deliveryCharge.amount === '0.00'
        ? zeroDelivery
        : deliveryFeeLabel(pharmacy.deliveryCharge.amount);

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

  async function apply(code: string) {
    const result = await dispatch(applyPharmacyCoupon(code));
    if (!applyPharmacyCoupon.fulfilled.match(result)) {
      setNotice(failureNotice(result.payload));
      return;
    }
    setNotice(null);
  }

  async function showAll(category: string) {
    let failure = searchFailed;
    const items = await collectShelfCategory(async (page) => {
      const result = await dispatch(
        readPharmacyShelf({
          pharmacyId: pharmacy!.pharmacyId,
          query,
          rx,
          category,
          page,
        }),
      );
      if (!readPharmacyShelf.fulfilled.match(result)) {
        failure = failureNotice(result.payload);
        return null;
      }
      return result.payload.shelf;
    });
    if (items === null) {
      setNotice(failure);
      return;
    }
    setExpanded((current) => ({ ...current, [category]: items }));
    setNotice(null);
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Gradient
        token="brand"
        style={[styles.header, { paddingTop: headerTop(insets.top) + spacing.sm }]}
      >
        <View style={styles.bar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={storeBack}
            onPress={() => navigation.goBack()}
            style={styles.back}
          >
            <Icon name="arrow-left" size={22} color={semantic.textOnBrand} />
            <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
              {storeBack}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={storeHelp}
            onPress={() => undefined}
            style={styles.help}
          >
            <Icon name="help" size={18} color={brand.forest} />
          </Pressable>
        </View>
      </Gradient>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cardWrap}>
          <StoreCard
            pharmacy={pharmacy}
            title={title}
            categories={categoryLine(sections.map((section) => section.name))}
          />
        </View>
        <View style={styles.body}>
          {coupons.length === 0 ? null : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.coupons}
            >
              {coupons.map((coupon) => (
                <Pressable
                  key={coupon.id}
                  accessibilityRole="button"
                  accessibilityLabel={coupon.title}
                  onPress={() => void apply(coupon.code)}
                  style={styles.coupon}
                >
                  <View style={styles.couponIcon}>
                    <Icon name="tag" size={18} color={brand.green700} />
                  </View>
                  <View style={styles.couponText}>
                    <Text variant="subheadlineEmphasized" numberOfLines={1}>
                      {coupon.title}
                    </Text>
                    <Text variant="caption1" color={gold.ink}>
                      {storeCouponApply(coupon.code)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <SearchField label={storeSearchLabel(title)} onCommit={setQuery} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            <FilterChip
              label={storeAllItems}
              selected={rx === 'all'}
              onPress={() => setRx('all')}
            />
            <FilterChip
              label={searchFilterOtc}
              selected={rx === 'otc'}
              onPress={() => setRx('otc')}
            />
            <FilterChip
              label={searchFilterRx}
              selected={rx === 'required'}
              onPress={() => setRx('required')}
            />
          </ScrollView>
          {notice === null ? null : (
            <Text variant="caption1" color={semantic.danger}>
              {notice}
            </Text>
          )}
          {status === 'loading' ? <Spinner label={storeLoading} /> : null}
          {status === 'failed' ? (
            <View style={styles.status}>
              <Button
                label={tryAgain}
                tone="outline"
                onPress={() => setAttempt((value) => value + 1)}
              />
            </View>
          ) : null}
          {status === 'ready' && sections.length === 0 ? (
            <Text variant="body" color={semantic.textSecondary}>
              {storeEmpty}
            </Text>
          ) : null}
          <View
            accessibilityLabel="Shelves"
            onLayout={(event) => setShelfTop(event.nativeEvent.layout.y)}
          >
            {sections.map((section) => (
              <View key={section.name} style={styles.section}>
                <Text variant="headline">{`${section.name} (${section.total})`}</Text>
                {section.items.length === 0 ? null : (
                  <View style={styles.products}>
                    {section.items.map((item, index) => (
                      <View key={item.productId}>
                        {index > 0 ? <View style={styles.divider} /> : null}
                        <ProductLine
                          item={item}
                          qty={basket[item.productId] ?? 0}
                          onOpen={() =>
                            navigation.navigate('Product', { productId: item.productId })
                          }
                          onQty={(qty) => void setQty(item.productId, qty)}
                        />
                      </View>
                    ))}
                  </View>
                )}
                {section.items.length >= section.total ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={storeShowAll(section.total, section.name)}
                    onPress={() => void showAll(section.name)}
                    style={styles.showAll}
                  >
                    <Text variant="subheadlineEmphasized" color={brand.green700}>
                      {storeShowAll(section.total, section.name)}
                    </Text>
                    <Icon name="chev-r" size={14} color={brand.green700} />
                  </Pressable>
                )}
              </View>
            ))}
          </View>
          <Details pharmacy={pharmacy} title={title} />
          <Text variant="caption1" color={semantic.textSecondary}>
            {storePrescription}
          </Text>
        </View>
      </ScrollView>
      <View style={[styles.chrome, { paddingBottom: insets.bottom }]}>
        <View style={styles.categoriesWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={storeCategories}
            onPress={() => scroll.current?.scrollTo({ y: shelfTop, animated: true })}
            style={styles.categories}
          >
            <Icon name="store" size={18} color={semantic.textOnBrand} />
            <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
              {storeCategories}
            </Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cartTitle}
          onPress={() => navigation.navigate('Tabs', { screen: 'Cart' })}
          style={styles.cart}
        >
          <View style={styles.cartCopy}>
            <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
              {cartBarAmount(rupeeAmount(total), delivery)}
            </Text>
            <Text variant="caption1" color={mint[200]}>
              {cartBarStore(title)}
            </Text>
          </View>
          <View style={styles.cartButton}>
            <Text variant="subheadlineEmphasized" color={semantic.textOnGold}>
              {cartTitle}
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

function StoreCard({
  pharmacy,
  title,
  categories,
}: {
  pharmacy: NearbyPharmacy;
  title: string;
  categories: string | null;
}) {
  const place = pharmacy.address || pharmacy.city || '';
  const licence = licenceLine(pharmacy.licenceNumber, pharmacy.pharmacistName);
  const hoursKnown =
    pharmacy.closed || pharmacy.closesOn !== null || pharmacy.openingHours.length > 0;
  const fee =
    pharmacy.deliveryCharge === null
      ? null
      : pharmacy.deliveryCharge.amount === '0.00'
        ? noDeliveryFee
        : deliveryFeeLabel(pharmacy.deliveryCharge.amount);
  return (
    <View style={styles.card}>
      <View style={styles.storeRow}>
        <View style={styles.avatar}>
          <Text variant="headline" color={brand.green700}>
            {pharmacyInitials(title)}
          </Text>
        </View>
        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text variant="headline" numberOfLines={1} style={styles.name}>
              {title}
            </Text>
            <Icon name="shield" size={16} color={semantic.action} />
          </View>
          {categories === null ? null : (
            <Text variant="caption1" color={semantic.textMuted} numberOfLines={1}>
              {categories}
            </Text>
          )}
          <Text variant="caption1" color={semantic.textMuted} numberOfLines={1}>
            {storePlace(place, distanceLabel(pharmacy.distanceKm))}
          </Text>
        </View>
        {hoursKnown ? (
          <View style={styles.open}>
            <Text
              variant="captionStrong"
              color={pharmacy.closed ? semantic.danger : brand.green700}
            >
              {pharmacy.closed ? closedLabel : storeOpen}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.delivery}>
        <Text variant="subheadlineEmphasized">{storeWindow}</Text>
        {hoursKnown ? (
          <Text variant="caption1" color={semantic.textSecondary}>
            {hoursLabel(pharmacy.closed, pharmacy.closesOn, pharmacy.opensAt)}
          </Text>
        ) : null}
        {fee === null ? null : <Text variant="subheadlineEmphasized">{fee}</Text>}
      </View>
      <View style={styles.dashed} />
      {licence === null ? null : (
        <Text variant="caption1" color={semantic.textMuted}>
          {licence}
        </Text>
      )}
      <Text variant="caption1" color={semantic.textMuted}>
        {storeStandard}
      </Text>
    </View>
  );
}

function Details({ pharmacy, title }: { pharmacy: NearbyPharmacy; title: string }) {
  const place = pharmacy.address?.trim() ?? '';
  const city = pharmacy.city?.trim() ?? '';
  const rows = [
    pharmacy.licenceNumber?.trim()
      ? { label: storeDrugLicence, value: pharmacy.licenceNumber.trim() }
      : null,
    pharmacy.pharmacistName?.trim()
      ? { label: storePharmacist, value: pharmacy.pharmacistName.trim() }
      : null,
    {
      label: storeAddressLabel,
      value: storeAddressLine(place, city, distanceLabel(pharmacy.distanceKm)),
    },
    pharmacy.closed || pharmacy.closesOn !== null || pharmacy.openingHours.length > 0
      ? {
          label: storeHours,
          value: hoursLabel(pharmacy.closed, pharmacy.closesOn, pharmacy.opensAt),
        }
      : null,
    pharmacy.deliveryCharge === null
      ? null
      : {
          label: storeDelivery,
          value:
            pharmacy.deliveryCharge.amount === '0.00'
              ? noDeliveryFee
              : deliveryFeeLabel(pharmacy.deliveryCharge.amount),
        },
  ].filter((row): row is { label: string; value: string } => row !== null);
  return (
    <View style={styles.details}>
      <Text variant="headline">{title}</Text>
      {rows.map((row) => (
        <View key={row.label}>
          <Text variant="caption1" color={semantic.textMuted}>
            {row.label}
          </Text>
          <Text variant="subheadlineEmphasized">{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

function ProductLine({
  item,
  qty,
  onOpen,
  onQty,
}: {
  item: ShelfItem;
  qty: number;
  onOpen: () => void;
  onQty: (qty: number) => void;
}) {
  const title = itemTitle(item);
  const price = moneyAmount(item.onlinePrice) ?? 0;
  const marked = moneyAmount(item.onlineMrp);
  const off = shelfDiscount(item);
  const pack = item.pack?.trim() ?? '';
  return (
    <View style={styles.line}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onOpen}
        style={styles.copy}
      >
        <Text variant="bodyLargeEmphasized" color={semantic.text}>
          {title}
        </Text>
        {pack.length === 0 ? null : (
          <Text variant="bodySmall" color={semantic.textMuted} numberOfLines={2}>
            {pack}
          </Text>
        )}
        <View style={styles.priceRow}>
          <Text variant="bodySmallMedium" color={semantic.text}>
            {rupeeAmount(price)}
          </Text>
          {marked !== null && marked > price ? (
            <Text variant="bodySmall" color={semantic.textMuted} style={styles.struck}>
              {rupeeAmount(marked)}
            </Text>
          ) : null}
          {off === null ? null : (
            <Text variant="labelMedium" color={semantic.savings}>
              {discountLabel(off)}
            </Text>
          )}
          {item.rxRequired ? (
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
          accessibilityLabel={openProductPhotoLabel(title)}
          onPress={onOpen}
        >
          <ProductPhoto item={item} />
        </Pressable>
        <CartQtyControl name={title} qty={qty} addStyle={styles.add} onChange={onQty} />
      </View>
    </View>
  );
}

function ProductPhoto({ item }: { item: ShelfItem }) {
  if (item.image === null) {
    return (
      <View style={[styles.photo, styles.photoFallback]}>
        <Icon name="pill" size={28} color={brand.green} />
      </View>
    );
  }
  return <Image accessible={false} source={{ uri: item.image }} style={styles.photo} />;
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
      style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}
    >
      <Text
        variant="subheadlineEmphasized"
        color={selected ? semantic.textOnBrand : semantic.textSecondary}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const SearchField = memo(function SearchField({
  label,
  onCommit,
}: {
  label: string;
  onCommit: (value: string) => void;
}) {
  const [text, setText] = useState('');
  const committed = useRef('');
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;
  useEffect(() => {
    if (text === committed.current) return;
    const handle = setTimeout(() => {
      committed.current = text;
      onCommitRef.current(text);
    }, shelfPauseMs);
    return () => clearTimeout(handle);
  }, [text]);
  return (
    <View style={styles.search}>
      <Icon name="search" size={18} color={semantic.textMuted} />
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={semantic.textMuted}
        value={text}
        onChangeText={setText}
        style={[styles.searchInput, { fontFamily: fontFamily[fontWeight.regular] }]}
      />
    </View>
  );
});
