import { Button, Icon, Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppDispatch } from '../../../../hooks/use-store';
import {
  bindCashfreeCallback,
  listenPaymentReturn,
  openCashfreeCheckout,
  unbindCashfreeCallback,
} from '../../../../services/payments';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { confirmPayment, loadOrder, reopenPayment } from '../../store/cart.thunks';
import type { CustomerOrder, OrderPayment } from '../../types/order-detail';
import { money } from '../../utils/cart-detail';
import {
  orderPlacedShortId,
  paymentBack,
  paymentConfirming,
  paymentErrorTitle,
  paymentFailedAmount,
  paymentFailedBadge,
  paymentFailedBody,
  paymentFailedDetail,
  paymentFailedHoldBody,
  paymentFailedHoldTitle,
  paymentFailedSafeBody,
  paymentFailedSafeTitle,
  paymentFailedTitle,
  paymentMissingSession,
  paymentMyOrders,
  paymentOpening,
  paymentPayAgain,
  paymentTitle,
  paymentWaiting,
  tryAgain,
} from '../../utils/copy';
import { paymentMethodLabel } from '../../utils/order-placed';
import { pollPaymentConfirm } from '../../utils/confirm-payment';
import {
  classifyConfirmResult,
  paymentNotice,
  sessionForCheckout,
  thrownNotice,
} from '../../utils/payment-flow';
import { paymentScreenStyles as styles } from './PaymentScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;
type ScreenRoute = RouteProp<DashboardStackParamList, 'Payment'>;

type Phase = 'loading' | 'opening' | 'waiting' | 'confirming' | 'failed' | 'error';

export function PaymentScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<ScreenRoute>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const orderId = route.params.orderId;
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [notice, setNotice] = useState<string | null>(null);
  const confirming = useRef(false);
  const opened = useRef(false);

  const goPlaced = useCallback(
    (id: string) => {
      navigation.replace('OrderPlaced', { orderId: id });
    },
    [navigation],
  );

  const applyOutcome = useCallback(
    (
      kind: ReturnType<typeof classifyConfirmResult>,
      next: CustomerOrder | null,
      error: string | null,
    ) => {
      if (next) setOrder(next);
      if (kind === 'settled' && next) {
        goPlaced(next.id);
        return;
      }
      if (kind === 'error' || kind === 'failed') {
        setNotice(error);
        setPhase('failed');
      }
    },
    [goPlaced],
  );

  const runConfirm = useCallback(async () => {
    if (confirming.current) return;
    confirming.current = true;
    setPhase('confirming');
    setNotice(null);
    try {
      const outcome = await pollPaymentConfirm(async () => {
        const result = await dispatch(confirmPayment(orderId));
        if (!confirmPayment.fulfilled.match(result)) {
          return {
            ok: false as const,
            error: paymentNotice(result.payload, paymentMissingSession),
          };
        }
        return { ok: true as const, order: result.payload };
      });
      applyOutcome(outcome.kind, outcome.order, outcome.error);
    } finally {
      confirming.current = false;
    }
  }, [applyOutcome, dispatch, orderId]);

  const startCheckout = useCallback((payment: OrderPayment) => {
    try {
      setPhase('opening');
      openCashfreeCheckout(payment);
      setPhase('waiting');
    } catch (error) {
      setNotice(thrownNotice(error, paymentMissingSession));
      setPhase('failed');
    }
  }, []);

  const ensureSessionAndPay = useCallback(
    async (current: CustomerOrder) => {
      const existing = sessionForCheckout(current);
      if (existing) {
        startCheckout(existing);
        return;
      }
      setPhase('opening');
      const result = await dispatch(reopenPayment(orderId));
      if (!reopenPayment.fulfilled.match(result)) {
        setNotice(paymentNotice(result.payload, paymentMissingSession));
        setPhase('failed');
        return;
      }
      const kind = classifyConfirmResult(result.payload, null);
      if (kind === 'settled') {
        applyOutcome(kind, result.payload, null);
        return;
      }
      const payment = sessionForCheckout(result.payload);
      setOrder(result.payload);
      if (!payment) {
        setNotice(paymentMissingSession);
        setPhase('failed');
        return;
      }
      startCheckout(payment);
    },
    [applyOutcome, dispatch, orderId, startCheckout],
  );

  useEffect(() => {
    bindCashfreeCallback({
      onVerify() {
        void runConfirm();
      },
      onError() {
        void runConfirm();
      },
    });
    const stop = listenPaymentReturn(orderId, order?.payment?.orderId, () => {
      void runConfirm();
    });
    return () => {
      unbindCashfreeCallback();
      stop();
    };
  }, [order?.payment?.orderId, orderId, runConfirm]);

  useEffect(() => {
    let active = true;
    async function boot() {
      setPhase('loading');
      const result = await dispatch(loadOrder(orderId));
      if (!active) return;
      if (!loadOrder.fulfilled.match(result)) {
        setNotice(paymentNotice(result.payload, paymentMissingSession));
        setPhase('error');
        return;
      }
      const kind = classifyConfirmResult(result.payload, null);
      applyOutcome(kind, result.payload, null);
      if (kind !== 'pending' || opened.current) return;
      opened.current = true;
      await ensureSessionAndPay(result.payload);
    }
    void boot();
    return () => {
      active = false;
    };
  }, [applyOutcome, dispatch, ensureSessionAndPay, orderId]);

  async function onPayAgain() {
    opened.current = true;
    await ensureSessionAndPay(order as CustomerOrder);
  }

  const statusCopy =
    phase === 'opening'
      ? paymentOpening
      : phase === 'confirming'
        ? paymentConfirming
        : phase === 'waiting'
          ? paymentWaiting
          : null;

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={paymentBack}
          onPress={() => navigation.goBack()}
        >
          <Text variant="body" color={semantic.textOnBrand}>
            {paymentBack}
          </Text>
        </Pressable>
        <Text variant="title3" color={semantic.textOnBrand}>
          {paymentTitle}
        </Text>
        {order && phase !== 'failed' && phase !== 'error' ? (
          <Text variant="footnote" color={semantic.textOnBrand}>
            {money(order.payable)}
          </Text>
        ) : null}
      </View>

      {phase === 'loading' ||
      phase === 'opening' ||
      phase === 'confirming' ||
      phase === 'waiting' ? (
        <View style={styles.center}>
          <ActivityIndicator color={brand.green} />
          {statusCopy ? <Text variant="body">{statusCopy}</Text> : null}
          {phase === 'waiting' ? (
            <Button label={paymentConfirming} tone="gold" onPress={() => void runConfirm()} />
          ) : null}
        </View>
      ) : null}

      {phase === 'failed' || phase === 'error' ? (
        <View style={styles.outcome}>
          <ScrollView
            style={styles.outcomeScroll}
            contentContainerStyle={styles.outcomeContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.hero}>
              <View style={styles.mark}>
                <Icon name="alert" size={28} color={semantic.danger} />
              </View>
              {phase === 'failed' ? (
                <Text variant="caption1" color={semantic.danger}>
                  {paymentFailedBadge}
                </Text>
              ) : null}
              <Text variant="title2" style={styles.heroTitle}>
                {phase === 'failed' ? paymentFailedTitle : paymentErrorTitle}
              </Text>
              <Text variant="body" color={semantic.textMuted} style={styles.heroBody}>
                {phase === 'failed' ? paymentFailedBody : notice}
              </Text>
            </View>

            {phase === 'failed' && order ? (
              <View style={styles.summary}>
                <View style={styles.summaryTop}>
                  <Text variant="footnote" color={semantic.textMuted}>
                    {paymentFailedAmount}
                  </Text>
                  <Text variant="title1">{money(order.payable)}</Text>
                  <Text variant="footnote" color={semantic.textSecondary}>
                    {`Order ${orderPlacedShortId(order.id)} · ${paymentMethodLabel(order.paymentMethod)}`}
                  </Text>
                </View>
                <View style={styles.facts}>
                  <View style={styles.fact}>
                    <View style={styles.factIcon}>
                      <Icon name="shield" size={18} color={brand.green} />
                    </View>
                    <View style={styles.factCopy}>
                      <Text variant="footnoteEmphasized">{paymentFailedSafeTitle}</Text>
                      <Text variant="footnote" color={semantic.textMuted}>
                        {paymentFailedSafeBody}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.fact}>
                    <View style={styles.factIcon}>
                      <Icon name="bag" size={18} color={brand.green} />
                    </View>
                    <View style={styles.factCopy}>
                      <Text variant="footnoteEmphasized">{paymentFailedHoldTitle}</Text>
                      <Text variant="footnote" color={semantic.textMuted}>
                        {paymentFailedHoldBody}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}

            {phase === 'failed' && notice ? (
              <View style={styles.notice}>
                <Text variant="caption1" color={semantic.textMuted}>
                  {paymentFailedDetail}
                </Text>
                <Text variant="footnote">{notice}</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
            {phase === 'failed' ? (
              <>
                <Button
                  label={paymentPayAgain}
                  tone="gold"
                  size="large"
                  style={styles.stretch}
                  onPress={() => void onPayAgain()}
                />
                <Button
                  label={paymentMyOrders}
                  tone="outline"
                  size="large"
                  style={styles.stretch}
                  onPress={() => navigation.navigate('Orders')}
                />
              </>
            ) : (
              <Button
                label={tryAgain}
                tone="gold"
                size="large"
                style={styles.stretch}
                onPress={() => {
                  opened.current = false;
                  void dispatch(loadOrder(orderId)).then((result) => {
                    if (loadOrder.fulfilled.match(result)) {
                      const kind = classifyConfirmResult(result.payload, null);
                      applyOutcome(kind, result.payload, null);
                      if (kind === 'pending') void ensureSessionAndPay(result.payload);
                    } else {
                      setNotice(paymentNotice(result.payload, paymentMissingSession));
                      setPhase('error');
                    }
                  });
                }}
              />
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}
