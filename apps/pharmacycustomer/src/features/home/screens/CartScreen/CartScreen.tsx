import { useCallback, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, View } from 'react-native';
import { CommonActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Spinner, Text } from '@medmate/base-components';
import { brand, gold, mint, semantic } from '@medmate/theme';

import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { selectSelectedAddress } from '../../../../store/selectors/address.selectors';
import { loadCheckoutOffers } from '../../store/home.slice';
import { placeOrder, runCartAction } from '../../store/cart.thunks';
import type { CartDetail, DeliveryKind, PaymentType } from '../../types/cart-detail';
import type { StoreCoupon } from '../../types/shelf';
import {
  effectiveCheckoutBlockers,
  emptyCartDetail,
  isZero,
  itemCount,
  money,
  placeOrderAllowed,
  savings,
  selectedPharmacyIds,
  stackIds,
  stackTitle,
  stepsDone,
} from '../../utils/cart-detail';
import {
  cartBrowse,
  cartCard,
  cartCashOnDelivery,
  cartChoosePharmacy,
  cartDeliverySpeedAccent,
  cartDeliverySpeedLead,
  cartEmptyBody,
  cartEmptyTitle,
  cartFailed,
  cartHelp,
  cartInstant,
  cartInstantEta,
  cartItemsAt,
  cartLoading,
  cartPayment,
  cartPlaceOrder,
  cartPlacing,
  cartRxPendingPlaceHint,
  cartScheduled,
  cartScheduledEta,
  cartSoon,
  cartSpeedHint,
  cartUnavailable,
  cartUnfulfillable,
  cartUpi,
  cartBlockerHint,
  cartToPayLine,
  checkoutTitle,
  notDeliveringAction,
  paymentMissingSession,
  tryAgain,
} from '../../utils/copy';
import { hasOpenPaymentSession, needsOnlinePayment } from '../../utils/payment';
import { CartBill } from './CartBill';
import { CartDeliverCard } from './CartDeliverCard';
import { CartMedicinesCard } from './CartMedicinesCard';
import { CartOffers } from './CartOffers';
import { CartPharmacyCard } from './CartPharmacyCard';
import { CartPrescriptionCard } from './CartPrescriptionCard';
import { CartProgress } from './CartProgress';
import { CartSection } from './CartSection';
import { cartScreenStyles as styles } from './CartScreen.styles';

export function openStack(name: string, params?: object) {
  return (navigation: { getParent(): { dispatch(action: unknown): void } | undefined }) => {
    const parent = navigation.getParent();
    if (!parent) return;
    parent.dispatch(CommonActions.navigate(name, params));
  };
}

export function failureMessage(payload: string | undefined): string {
  return payload ?? cartFailed;
}

function optimisticCart(
  current: CartDetail,
  action: Parameters<typeof runCartAction>[0],
): CartDetail {
  if (action.kind === 'qty') {
    return {
      ...current,
      lines: current.lines.map((line) =>
        line.productId === action.productId ? { ...line, qty: action.qty } : line,
      ),
    };
  }
  if (action.kind === 'remove') {
    return {
      ...current,
      lines: current.lines.filter((line) => line.productId !== action.productId),
    };
  }
  if (action.kind === 'payment') {
    return {
      ...current,
      paymentMethod: action.type,
      checkoutBlockers: current.checkoutBlockers.filter(
        (blocker) => blocker !== 'SELECT_PAYMENT_METHOD',
      ),
    };
  }
  if (action.kind === 'delivery') {
    return {
      ...current,
      deliveryType: action.type,
      checkoutBlockers: current.checkoutBlockers.filter(
        (blocker) => blocker !== 'SELECT_DELIVERY_TYPE',
      ),
    };
  }
  if (action.kind === 'prescription') {
    return {
      ...current,
      prescriptionUploadId: action.uploadId,
      prescription: {
        ...current.prescription,
        statuses: current.prescription.statuses.map(() => 'VERIFIED'),
      },
      checkoutBlockers: current.checkoutBlockers.filter(
        (blocker) => blocker !== 'PRESCRIPTION_REQUIRED',
      ),
    };
  }
  return current;
}

export function CartScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const address = useAppSelector(selectSelectedAddress);
  const [cart, setCart] = useState<CartDetail>(emptyCartDetail);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState(cartFailed);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [chargesOpen, setChargesOpen] = useState(false);
  const [offers, setOffers] = useState<StoreCoupon[]>([]);
  const loaded = useRef(false);
  const mutating = useRef(false);
  const offerKey = useRef('');

  const refreshOffers = useCallback(
    async (pharmacyIds: string[]) => {
      const key = pharmacyIds.join('\n');
      offerKey.current = key;
      if (pharmacyIds.length === 0) {
        setOffers([]);
        return;
      }
      const coupons = await dispatch(loadCheckoutOffers(pharmacyIds)).unwrap();
      if (offerKey.current !== key) return;
      setOffers(coupons);
    },
    [dispatch],
  );

  const refresh = useCallback(async () => {
    if (!loaded.current) setStatus('loading');
    setNotice(null);
    const result = await dispatch(runCartAction({ kind: 'load' }));
    if (!runCartAction.fulfilled.match(result)) {
      setStatus('failed');
      setError(failureMessage(result.payload));
      return;
    }
    setCart(result.payload);
    loaded.current = true;
    setStatus('ready');
    void refreshOffers(selectedPharmacyIds(result.payload));
  }, [dispatch, refreshOffers]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void refresh();
      });
      return () => subscription.remove();
    }, [refresh]),
  );

  async function mutate(action: Parameters<typeof runCartAction>[0]) {
    if (mutating.current) return;
    mutating.current = true;
    setNotice(null);
    const previous = cart;
    const next = optimisticCart(cart, action);
    if (next !== cart) setCart(next);
    const lineChange = action.kind === 'qty' || action.kind === 'remove';
    if (!lineChange) setBusy(true);
    const result = await dispatch(runCartAction(action));
    if (!lineChange) setBusy(false);
    mutating.current = false;
    if (!runCartAction.fulfilled.match(result)) {
      setCart(previous);
      setNotice(failureMessage(result.payload));
      return;
    }
    setCart(result.payload);
    setStatus('ready');
    if (action.kind === 'pharmacies') void refreshOffers(selectedPharmacyIds(result.payload));
  }

  async function onPlace() {
    setPlacing(true);
    setNotice(null);
    const result = await dispatch(placeOrder(cart.totals.payable));
    if (!placeOrder.fulfilled.match(result)) {
      // The pharmacy may have closed or paused since the cart was read.
      const latest = await dispatch(runCartAction({ kind: 'load' }));
      if (runCartAction.fulfilled.match(latest)) setCart(latest.payload);
      setPlacing(false);
      setNotice(failureMessage(result.payload));
      return;
    }
    setPlacing(false);
    const order = result.payload;
    if (needsOnlinePayment(order)) {
      if (!hasOpenPaymentSession(order.payment)) {
        setNotice(paymentMissingSession);
        return;
      }
      openStack('Payment', { orderId: order.id })(navigation);
      return;
    }
    openStack('OrderPlaced', { orderId: order.id })(navigation);
  }

  const empty = cart.lines.length === 0;
  const blockers = effectiveCheckoutBlockers(cart);
  const canPlace = placeOrderAllowed(cart);
  const unavailable = cartUnavailable(blockers, cart.opensAt, new Date());
  const unreachable = unavailable !== null && cart.stacks.length === 0;
  // Above the button, so a refused order is explained wherever the page is scrolled.
  const hint =
    notice ??
    (canPlace ? null : (unavailable ?? cartBlockerHint(blockers, cart.prescription.statuses)));
  const pendingRxPlace =
    canPlace &&
    cart.prescription.required &&
    cart.prescriptionUploadId !== null &&
    cart.prescription.statuses.includes('PENDING_VERIFICATION');
  const done = stepsDone(blockers, empty);
  const selected = cart.stacks.find((stack) => stack.selected) ?? null;
  const pharmacyName = selected ? stackTitle(selected) : null;
  const count = itemCount(cart.lines);
  const saved = savings(cart.lines);
  const rxCount = cart.lines.filter((line) => line.requiresPrescription).length;
  const openRx = () => openStack('UploadPrescription', { purpose: 'cart' })(navigation);

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.bar}>
          <Text variant="title3" color={semantic.textOnBrand}>
            {checkoutTitle}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cartHelp}
            onPress={() => openStack('Help')(navigation)}
            style={styles.help}
          >
            <Icon name="help" size={14} color={semantic.textOnBrand} />
            <Text variant="callout" color={semantic.textOnBrand}>
              {cartHelp}
            </Text>
          </Pressable>
        </View>
        <View style={styles.headerMeta}>
          <Text variant="footnote" color={mint[200]}>
            {cartItemsAt(count, pharmacyName)}
          </Text>
        </View>
        <CartProgress done={done} />
      </View>

      {status === 'loading' ? (
        <View style={styles.statusBox}>
          <View style={styles.statusIcon}>
            <Spinner />
          </View>
          <View style={styles.statusCopy}>
            <Text variant="title3">{cartLoading}</Text>
          </View>
        </View>
      ) : null}

      {status === 'failed' ? (
        <View style={styles.statusBox}>
          <View style={[styles.statusIcon, styles.statusIconWarn]}>
            <Icon name="alert" size={28} color={gold[300]} />
          </View>
          <View style={styles.statusCopy}>
            <Text variant="title3" style={{ textAlign: 'center' }}>
              {error}
            </Text>
            <Button label={tryAgain} tone="gold" onPress={() => void refresh()} />
          </View>
        </View>
      ) : null}

      {status === 'ready' && empty ? (
        <View style={styles.statusBox}>
          <View style={styles.statusIcon}>
            <Icon name="bag" size={28} color={brand.forest} />
          </View>
          <View style={styles.statusCopy}>
            <Text variant="title3" style={{ textAlign: 'center' }}>
              {cartEmptyTitle}
            </Text>
            <Text color={semantic.textMuted} style={{ textAlign: 'center' }}>
              {cartEmptyBody}
            </Text>
            <Button
              label={cartBrowse}
              tone="forest"
              onPress={() => openStack('Pharmacies')(navigation)}
            />
          </View>
        </View>
      ) : null}

      {status === 'ready' && !empty ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {cart.notice ? (
            <View style={styles.callout}>
              <Icon name="alert" size={16} color={gold[300]} />
              <Text variant="footnote" style={{ flex: 1 }}>
                {cart.notice}
              </Text>
            </View>
          ) : null}

          {unavailable ? (
            <View style={styles.callout}>
              <Icon name="store" size={16} color={brand.forest} />
              <Text variant="footnote" style={{ flex: 1 }}>
                {unavailable}
              </Text>
              {unreachable ? (
                <Button
                  label={notDeliveringAction}
                  tone="outline"
                  onPress={() => openStack('AddressPicker')(navigation)}
                />
              ) : null}
            </View>
          ) : null}

          <CartMedicinesCard
            lines={cart.lines}
            unfulfillable={unreachable ? [] : cart.unfulfillableItems}
            disabled={busy}
            onAdd={() => openStack('Search')(navigation)}
            onOpen={(productId) => openStack('Product', { productId })(navigation)}
            onQty={(productId, qty) => {
              if (qty <= 0) void mutate({ kind: 'remove', productId });
              else void mutate({ kind: 'qty', productId, qty });
            }}
          />

          <CartDeliverCard
            address={address}
            onChange={() => openStack('AddressPicker')(navigation)}
            onNote={() => openStack('AddressPicker')(navigation)}
          />

          {unreachable ? null : (
            <CartSection title={cartChoosePharmacy} icon="bag">
              {cart.stacks.length === 0 ? (
                <View style={styles.callout}>
                  <Icon name="info" size={16} color={brand.forest} />
                  <Text variant="footnote" style={{ flex: 1 }}>
                    {cartUnfulfillable(cart.unfulfillableItems)}
                  </Text>
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.stackRail}
                  contentContainerStyle={styles.stackRailContent}
                >
                  {cart.stacks.map((stack) => (
                    <CartPharmacyCard
                      key={stack.rank}
                      stack={stack}
                      lowest={stack.rank <= 2}
                      disabled={busy}
                      onSelect={() =>
                        void mutate({ kind: 'pharmacies', pharmacyIds: stackIds(stack) })
                      }
                    />
                  ))}
                </ScrollView>
              )}
            </CartSection>
          )}

          {cart.prescription.required ? (
            <CartPrescriptionCard
              rxCount={rxCount}
              attachedUploadId={cart.prescriptionUploadId}
              statuses={cart.prescription.statuses}
              busy={busy}
              onUpload={openRx}
              onSelect={(uploadId) => void mutate({ kind: 'prescription', uploadId })}
            />
          ) : null}

          <View style={styles.speedCard}>
            <Text variant="title3">
              {cartDeliverySpeedLead}{' '}
              <Text variant="title3" color={brand.green}>
                {cartDeliverySpeedAccent}
              </Text>
            </Text>
            <View style={styles.speedRow}>
              {[...cart.deliveryTypes]
                .filter((option) => option.type === 'INSTANT' || option.type === 'STANDARD')
                .sort((a, b) => a.type.localeCompare(b.type))
                .map((option) => {
                  const instant = option.type === 'INSTANT';
                  const on = cart.deliveryType === option.type;
                  const label = instant ? cartInstant : cartScheduled;
                  const eta = instant ? cartInstantEta : cartScheduledEta;
                  const fee = money(option.fee);
                  return (
                    <Pressable
                      key={option.type}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on, disabled: !option.enabled || busy }}
                      accessibilityLabel={label}
                      disabled={!option.enabled || busy}
                      onPress={() =>
                        void mutate({ kind: 'delivery', type: option.type as DeliveryKind })
                      }
                      style={[
                        styles.speed,
                        on ? styles.speedOn : null,
                        option.enabled ? null : styles.speedOff,
                      ]}
                    >
                      <Icon
                        name={instant ? 'bolt' : 'clock'}
                        size={22}
                        color={on ? gold[300] : brand.green}
                      />
                      <Text variant="callout" color={on ? semantic.textOnBrand : semantic.text}>
                        {label}
                      </Text>
                      <Text variant="footnote" color={on ? mint[200] : semantic.textMuted}>
                        {eta}
                      </Text>
                      <Text
                        variant="callout"
                        color={on ? gold[300] : isZero(option.fee) ? brand.green : semantic.text}
                      >
                        {fee}
                      </Text>
                    </Pressable>
                  );
                })}
            </View>
            <Text variant="footnote" color={semantic.textMuted} style={styles.speedHint}>
              {cartSpeedHint}
            </Text>
          </View>

          <CartOffers
            coupons={offers}
            appliedCode={cart.couponCode}
            appliedProblem={cart.couponProblem}
            discount={cart.totals.discount}
            busy={busy}
            onViewAll={() => openStack('Offers')(navigation)}
            onApply={(code) => void mutate({ kind: 'coupon', code })}
            onClear={() => void mutate({ kind: 'clearCoupon' })}
          />

          <CartBill
            totals={cart.totals}
            count={count}
            saved={saved}
            chargesOpen={chargesOpen}
            onToggleCharges={() => setChargesOpen((open) => !open)}
          />

          <CartSection title={cartPayment} icon="cash">
            <View style={styles.payRow}>
              {cart.paymentMethods.map((method) => {
                const on = cart.paymentMethod === method.type;
                const label =
                  method.type === 'COD'
                    ? cartCashOnDelivery
                    : method.type === 'UPI'
                      ? cartUpi
                      : cartCard;
                const icon =
                  method.type === 'COD' ? 'cash' : method.type === 'UPI' ? 'upi' : 'card';
                return (
                  <Pressable
                    key={method.type}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on, disabled: !method.enabled || busy }}
                    accessibilityLabel={label}
                    disabled={!method.enabled || busy}
                    onPress={() =>
                      void mutate({ kind: 'payment', type: method.type as PaymentType })
                    }
                    style={[
                      styles.pay,
                      on ? styles.payOn : null,
                      method.enabled ? null : styles.payOff,
                    ]}
                  >
                    {!method.enabled ? (
                      <View style={styles.soon}>
                        <Text variant="caption2" color={on ? mint[200] : semantic.textMuted}>
                          {cartSoon}
                        </Text>
                      </View>
                    ) : null}
                    <View style={[styles.payIcon, on ? styles.payIconOn : null]}>
                      <Icon name={icon} size={18} color={on ? gold[300] : brand.forest} />
                    </View>
                    <Text
                      variant="footnote"
                      color={on ? semantic.textOnBrand : semantic.text}
                      style={{ textAlign: 'center' }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </CartSection>
        </ScrollView>
      ) : null}

      {status === 'ready' && !empty ? (
        <View style={[styles.footerWrap, { paddingBottom: insets.bottom }]}>
          {hint ? (
            <Text variant="caption1" color={semantic.textMuted} style={styles.hint}>
              {hint}
            </Text>
          ) : null}
          {pendingRxPlace ? (
            <Text variant="caption1" color={semantic.textMuted} style={styles.hint}>
              {cartRxPendingPlaceHint}
            </Text>
          ) : null}
          <View style={styles.footer}>
            <View style={styles.footerCopy}>
              <Text variant="caption1" color={mint[200]}>
                {cartToPayLine(cart.paymentMethod, money(cart.totals.payable))}
              </Text>
              <Text variant="title3" color={semantic.textOnBrand}>
                {money(cart.totals.payable)}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={placing ? cartPlacing : cartPlaceOrder}
              accessibilityState={{ disabled: !canPlace || placing }}
              disabled={!canPlace || placing}
              onPress={() => void onPlace()}
              style={[styles.place, canPlace ? null : styles.placeOff]}
            >
              <Text variant="callout" color={brand.forest}>
                {placing ? cartPlacing : cartPlaceOrder}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
