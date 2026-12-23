import { useEffect, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { Button, Text, Rise } from '@medmate/base-components';

import { addressLabel, deliverTo } from '../../../address/utils/copy';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { selectSelectedAddress } from '../../../../store/selectors/address.selectors';
import {
  selectHomeBalance,
  selectHomeCoupons,
  selectHomeError,
  selectHomePharmacies,
  selectHomeSections,
  selectHomeStatus,
  selectHomeStoreCoupons,
} from '../../../../store/selectors/home.selectors';
import type { Session } from '../../../../types/session';
import { CategoryGrid } from '../../components/CategoryGrid/CategoryGrid';
import { HomeHero } from '../../components/HomeHero/HomeHero';
import { HomeTopBar } from '../../components/HomeTopBar/HomeTopBar';
import { NotDelivering } from '../../components/NotDelivering/NotDelivering';
import { OffersRail } from '../../components/OffersRail/OffersRail';
import { OrderAgainRail } from '../../components/OrderAgainRail/OrderAgainRail';
import { PharmacyRail } from '../../components/PharmacyRail/PharmacyRail';
import { listOrders } from '../../store/cart.thunks';
import type { HomeStatus } from '../../store/home.slice';
import { loadHome, loadWallet, refreshNearby, savePharmacyLine } from '../../store/home.slice';
import type { OrderAgainItem } from '../../utils/order-again';
import { latestOrder, orderAgainItems, orderAgainPreview } from '../../utils/order-again';
import { chooseAddress, homeFailed, tryAgain } from '../../utils/copy';
import { categoryChips } from '../../utils/listing';
import { fastestOpenMinutes, onlinePharmacies } from '../../utils/pharmacies';
import { HomeSkeleton } from './HomeSkeleton';
import { useHomeScreenStyles } from './HomeScreen.styles';

export function headerEmail(session: Session | null): string | null {
  if (session === null) return null;
  return session.account.email;
}

export type HomePhase = 'idle' | 'loading' | 'ready' | 'failed';

export function homeBody(hasAddress: boolean, status: HomeStatus): HomePhase {
  if (!hasAddress) return 'idle';
  if (status === 'failed') return 'failed';
  if (status === 'ready') return 'ready';
  return 'loading';
}

export function failureCopy(error: string | null): string {
  return error ?? homeFailed;
}

export function openPharmacies(navigation: {
  getParent(): { dispatch(action: unknown): void } | undefined;
}): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('Pharmacies'));
}

export function openPharmacy(
  navigation: {
    getParent(): { dispatch(action: unknown): void } | undefined;
  },
  pharmacyId: string,
): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('Pharmacy', { pharmacyId }));
}
export function openRequests(navigation: {
  getParent(): { dispatch(action: unknown): void } | undefined;
}): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('MedicineRequests'));
}

export function openAccount(navigation: {
  getParent(): { dispatch(action: unknown): void } | undefined;
}): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('Account'));
}

export function openOffers(navigation: {
  getParent(): { dispatch(action: unknown): void } | undefined;
}): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('Offers'));
}

export function openOrders(navigation: {
  getParent(): { dispatch(action: unknown): void } | undefined;
}): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('Orders'));
}

export function openSearch(
  navigation: {
    getParent(): { dispatch(action: unknown): void } | undefined;
  },
  query = '',
): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('Search', { query }));
}

export function openProduct(
  navigation: {
    getParent(): { dispatch(action: unknown): void } | undefined;
  },
  productId: string,
): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('Product', { productId }));
}

export function openCategory(
  navigation: {
    getParent(): { dispatch(action: unknown): void } | undefined;
  },
  category: string,
): void {
  const parent = navigation.getParent();
  if (parent === undefined) return;
  parent.dispatch(CommonActions.navigate('CategoryListing', { category }));
}

export type HomeScreenProps = {
  /** False while another screen covers Home. */
  awake?: boolean;
  onSeeAll?: () => void;
  onPharmacy?: (pharmacyId: string) => void;
  onSearch?: () => void;
  onUpload?: () => void;
  onRequest?: () => void;
  onCategory?: (category: string) => void;
  onProfile?: () => void;
  onOffers?: () => void;
  onOrders?: () => void;
  onProduct?: (productId: string) => void;
  onCart?: () => void;
  onAddress?: () => void;
};

function noop() {
  return undefined;
}

export function HomeScreen({
  onSeeAll = noop,
  onPharmacy = noop,
  onSearch = noop,
  onUpload = noop,
  onRequest = noop,
  onCategory = noop,
  onProfile = noop,
  onOffers = noop,
  onOrders = noop,
  onProduct = noop,
  onCart = noop,
  onAddress = noop,
  awake,
}: HomeScreenProps) {
  const styles = useHomeScreenStyles();
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const selected = useAppSelector(selectSelectedAddress);
  const status = useAppSelector(selectHomeStatus);
  const sections = useAppSelector(selectHomeSections);
  const pharmacies = useAppSelector(selectHomePharmacies);
  const coupons = useAppSelector(selectHomeCoupons);
  const storeCoupons = useAppSelector(selectHomeStoreCoupons);
  const balance = useAppSelector(selectHomeBalance);
  const error = useAppSelector(selectHomeError);
  const phase = homeBody(selected !== null, status);
  const online = onlinePharmacies(pharmacies);
  const notDelivering = phase === 'ready' && online.length === 0;
  const label = selected ? addressLabel(selected.label) : chooseAddress;
  const [againItems, setAgainItems] = useState<OrderAgainItem[]>([]);
  const [basket, setBasket] = useState<Record<string, number>>({});

  useEffect(() => {
    void dispatch(loadWallet());
  }, [dispatch, session]);

  useEffect(() => {
    if (!selected) return;
    void dispatch(loadHome());
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void dispatch(refreshNearby());
    });
    return () => subscription.remove();
  }, [dispatch, selected]);

  useEffect(() => {
    if (phase !== 'ready') return;
    let active = true;
    void dispatch(listOrders()).then((result) => {
      if (!active) return;
      if (!listOrders.fulfilled.match(result)) {
        setAgainItems([]);
        return;
      }
      const order = latestOrder(result.payload.orders);
      setAgainItems(order === null ? [] : orderAgainItems(order));
    });
    return () => {
      active = false;
    };
  }, [dispatch, phase]);

  async function setQty(productId: string, qty: number) {
    const result = await dispatch(savePharmacyLine({ productId, qty }));
    if (!savePharmacyLine.fulfilled.match(result)) return;
    setBasket((current) => {
      if (qty <= 0) {
        const next = { ...current };
        delete next[productId];
        return next;
      }
      return { ...current, [productId]: qty };
    });
  }

  async function reorderAll(items: OrderAgainItem[]) {
    for (const item of items) {
      const result = await dispatch(savePharmacyLine({ productId: item.productId, qty: item.qty }));
      if (!savePharmacyLine.fulfilled.match(result)) continue;
      setBasket((current) => ({ ...current, [item.productId]: item.qty }));
    }
    onCart();
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <HomeTopBar
        email={headerEmail(session)}
        balance={balance}
        addressLabel={label}
        addressLine={selected?.line1 ?? ''}
        addressActionLabel={selected ? deliverTo(label) : chooseAddress}
        onAddressPress={onAddress}
        onProfile={onProfile}
        onWallet={onOffers}
      />
      {notDelivering ? (
        <NotDelivering paused={pharmacies.length > 0} onChangeAddress={onAddress} />
      ) : (
        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <HomeHero
            awake={awake}
            minutes={fastestOpenMinutes(online)}
            categories={categoryChips(sections)}
            coupons={coupons}
            onSearchPress={onSearch}
            onUploadPress={onUpload}
            onRequestPress={onRequest}
            onCouponPress={onOffers}
            onCategoryPress={onCategory}
          />
          <View style={styles.feed}>
            {phase === 'loading' ? <HomeSkeleton /> : null}
            {phase === 'failed' ? (
              <View style={styles.status}>
                <Text variant="body">{failureCopy(error)}</Text>
                <Button label={tryAgain} tone="outline" onPress={() => void dispatch(loadHome())} />
              </View>
            ) : null}
            {phase === 'ready' ? (
              <Rise style={styles.sections}>
                <CategoryGrid sections={sections} onCategoryPress={onCategory} />
                <OrderAgainRail
                  items={againItems}
                  preview={orderAgainPreview(againItems)}
                  basket={basket}
                  onMyOrders={onOrders}
                  onReorder={() => void reorderAll(againItems)}
                  onOpen={onProduct}
                  onQty={(productId, qty) => void setQty(productId, qty)}
                />
                <OffersRail coupons={storeCoupons} onSeeAll={onOffers} />
                <PharmacyRail pharmacies={pharmacies} onSeeAll={onSeeAll} onOpen={onPharmacy} />
              </Rise>
            ) : null}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
