import {
  Button,
  Gradient,
  Icon,
  Spinner,
  Text,
  useTheme,
  Pressable,
} from '@medmate/base-components';
import { brand, mint } from '@medmate/theme';
import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';

import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { selectHomeBalance } from '../../../../store/selectors/home.selectors';
import { AccountFrame } from '../../../profile/components/AccountFrame';
import { applyPharmacyCoupon, loadOffers, loadWallet } from '../../store/home.slice';
import type { CartSnapshot } from '../../types/cart';
import type { StoreCoupon } from '../../types/shelf';
import {
  offersAddressBody,
  offersAddressTitle,
  offersAppliedLabel,
  offersApply,
  offersApplyLabel,
  offersBalanceBlank,
  offersBest,
  offersCartReady,
  offersCheckout,
  offersCodeLabel,
  offersCodePlaceholder,
  offersEmptyBody,
  offersEmptyCart,
  offersEmptyTitle,
  offersFailed,
  offersFailure,
  offersForYou,
  offersHowAccent,
  offersHowLead,
  offersInviteBody,
  offersInviteTitle,
  offersLead,
  offersLoading,
  offersMoneyBody,
  offersMoneyLead,
  offersMoneyTitle,
  offersOff,
  offersRefer,
  offersRuleMoney,
  offersRuleOne,
  offersRuleRx,
  offersSaveAccent,
  offersSaveLead,
  offersTermsLabel,
  offersTitle,
  rupee,
  tryAgain,
} from '../../utils/copy';
import {
  bestCouponId,
  couponFigure,
  couponRequirement,
  normalizeCode,
  sameCode,
} from '../../utils/offers';
import { useOffersScreenStyles } from './OffersScreen.styles';

const rules = [offersRuleOne, offersRuleMoney, offersRuleRx];

export type OffersScreenProps = {
  onBack: () => void;
  onRefer: () => void;
  onCheckout: () => void;
};

export function OffersScreen({ onBack, onRefer, onCheckout }: OffersScreenProps) {
  const styles = useOffersScreenStyles();
  const { semantic } = useTheme();
  const dispatch = useAppDispatch();
  const balance = useAppSelector(selectHomeBalance);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState(offersFailed);
  const [coupons, setCoupons] = useState<StoreCoupon[]>([]);
  const [cart, setCart] = useState<CartSnapshot | null>(null);
  const [addressed, setAddressed] = useState(false);
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [applying, setApplying] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setNotice(null);
    void dispatch(loadWallet());
    void dispatch(loadOffers()).then((result) => {
      if (!active) return;
      if (!loadOffers.fulfilled.match(result)) {
        setStatus('failed');
        setError(offersFailure(result.payload));
        return;
      }
      setCoupons(result.payload.coupons);
      setCart(result.payload.cart);
      setAddressed(result.payload.addressed);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, [attempt, dispatch]);

  async function submit(raw: string) {
    const next = normalizeCode(raw);
    setApplying(next);
    setNotice(null);
    const result = await dispatch(applyPharmacyCoupon(next));
    setApplying(null);
    if (!applyPharmacyCoupon.fulfilled.match(result)) {
      setNotice(offersFailure(result.payload));
      return;
    }
    setCart(result.payload);
    setCode('');
    setNotice(null);
  }

  const ready = status === 'ready' && cart !== null;
  const best = bestCouponId(coupons);
  const saved = cart?.couponCode ?? null;
  const alert = notice ?? cart?.couponProblem ?? null;

  return (
    <AccountFrame
      title={offersTitle}
      onBack={onBack}
      header={
        <View style={styles.header}>
          <Text variant="title1" color={semantic.textOnBrand}>
            {offersSaveLead}
            <Text variant="title1" color={brand.gold}>
              {offersSaveAccent}
            </Text>
          </Text>
          {ready ? (
            <Text variant="footnote" color={mint[200]}>
              {offersLead(addressed, coupons.length)}
            </Text>
          ) : null}
        </View>
      }
    >
      {status === 'loading' ? <Spinner label={offersLoading} /> : null}
      {status === 'failed' ? (
        <View style={styles.status}>
          <Text variant="body">{error}</Text>
          <Button
            label={tryAgain}
            tone="outline"
            onPress={() => setAttempt((current) => current + 1)}
          />
        </View>
      ) : null}
      {ready ? (
        <Gradient token="gold" style={styles.money}>
          <View style={styles.moneyTop}>
            <View style={styles.moneyIcon}>
              <Icon name="wallet" size={22} color={brand.gold} />
            </View>
            <View style={styles.moneyCopy}>
              <Text variant="eyebrow" color={brand.forest}>
                {offersMoneyTitle}
              </Text>
              <Text variant="title1" color={brand.forest}>
                {balance === null ? offersBalanceBlank : rupee(balance)}
              </Text>
            </View>
          </View>
          <Text variant="footnote" color={brand.forest}>
            {offersMoneyLead}
          </Text>
          <Text variant="caption1" color={brand.forest}>
            {offersMoneyBody}
          </Text>
          <View style={styles.actions}>
            <Button label={offersRefer} tone="forest" onPress={onRefer} />
            <Button label={offersCheckout} tone="forest" onPress={onCheckout} />
          </View>
        </Gradient>
      ) : null}
      {ready ? (
        <View style={styles.codeCard}>
          <Text variant="subheadlineEmphasized">{offersCodeLabel}</Text>
          <View style={styles.codeRow}>
            <TextInput
              accessibilityLabel={offersCodeLabel}
              value={code}
              placeholder={offersCodePlaceholder}
              placeholderTextColor={semantic.textFaint}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={20}
              onChangeText={setCode}
              style={styles.codeInput}
            />
            <Button
              label={offersApply}
              tone="forest"
              disabled={normalizeCode(code).length === 0 || applying !== null}
              onPress={() => void submit(code)}
            />
          </View>
          {alert === null ? null : (
            <Text variant="caption1" color={semantic.danger}>
              {alert}
            </Text>
          )}
          <Text variant="caption1" color={semantic.textMuted}>
            {cart.lineCount === 0 ? offersEmptyCart : offersCartReady}
          </Text>
        </View>
      ) : null}
      {ready && coupons.length > 0 ? (
        <View style={styles.section}>
          <Text variant="eyebrow" color={semantic.textMuted}>
            {offersForYou}
          </Text>
          {coupons.map((coupon) => (
            <CouponCard
              key={coupon.id}
              coupon={coupon}
              best={coupon.id === best}
              applied={sameCode(coupon.code, saved)}
              busy={applying !== null}
              onApply={() => void submit(coupon.code)}
            />
          ))}
        </View>
      ) : null}
      {ready && coupons.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Icon name="percent" size={32} color={semantic.textAccent} />
          </View>
          <Text variant="title3" style={styles.emptyCopy}>
            {addressed ? offersEmptyTitle : offersAddressTitle}
          </Text>
          <Text variant="footnote" color={semantic.textSecondary} style={styles.emptyCopy}>
            {addressed ? offersEmptyBody : offersAddressBody}
          </Text>
        </View>
      ) : null}
      {ready ? (
        <View style={styles.codeCard}>
          <Text variant="headline">
            {offersHowLead}
            <Text variant="headline" color={semantic.textAccent}>
              {offersHowAccent}
            </Text>
          </Text>
          <Rules />
        </View>
      ) : null}
      {ready ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={offersInviteTitle}
          onPress={onRefer}
          style={styles.invite}
        >
          <View style={styles.inviteIcon}>
            <Icon name="gift" size={22} color={brand.gold} />
          </View>
          <View style={styles.inviteCopy}>
            <Text variant="subheadlineEmphasized" color={semantic.textOnBrand}>
              {offersInviteTitle}
            </Text>
            <Text variant="caption1" color={mint[200]}>
              {offersInviteBody}
            </Text>
          </View>
          <Icon name="chev-r" size={16} color={semantic.textOnBrand} />
        </Pressable>
      ) : null}
    </AccountFrame>
  );
}

function CouponCard({
  coupon,
  best,
  applied,
  busy,
  onApply,
}: {
  coupon: StoreCoupon;
  best: boolean;
  applied: boolean;
  busy: boolean;
  onApply: () => void;
}) {
  const styles = useOffersScreenStyles();
  const { semantic } = useTheme();
  const [open, setOpen] = useState(false);
  const label = applied ? offersAppliedLabel(coupon.code) : offersApplyLabel(coupon.code);
  return (
    <View style={styles.coupon}>
      <View style={styles.stub}>
        <Text variant="title2" color={semantic.savings}>
          {couponFigure(coupon)}
        </Text>
        <Text variant="caption1" color={semantic.savings}>
          {offersOff}
        </Text>
      </View>
      <View style={styles.body}>
        <View style={styles.codeLine}>
          <View style={styles.codePill}>
            <Text variant="caption1" color={semantic.text}>
              {coupon.code}
            </Text>
          </View>
          {best ? (
            <View style={styles.bestPill}>
              <Text variant="caption1" color={semantic.textAccentStrong}>
                {offersBest}
              </Text>
            </View>
          ) : null}
        </View>
        <Text variant="subheadlineEmphasized">{coupon.title}</Text>
        <Text variant="caption1" color={semantic.textMuted}>
          {couponRequirement(coupon)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={offersTermsLabel(coupon.code)}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((current) => !current)}
          style={styles.terms}
        >
          <Text variant="caption1" color={semantic.textSecondary}>
            Terms
          </Text>
          <Icon name={open ? 'chev-d' : 'chev-r'} size={12} color={semantic.textMuted} />
        </Pressable>
        {open ? <Rules /> : null}
        <View style={styles.apply}>
          <Button label={label} tone="forest" disabled={applied || busy} onPress={onApply} />
        </View>
      </View>
    </View>
  );
}

function Rules() {
  const styles = useOffersScreenStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.rules}>
      {rules.map((rule) => (
        <View key={rule} style={styles.rule}>
          <Icon name="check" size={14} color={semantic.textAccent} />
          <Text variant="caption1" color={semantic.textSecondary} style={styles.ruleCopy}>
            {rule}
          </Text>
        </View>
      ))}
    </View>
  );
}
