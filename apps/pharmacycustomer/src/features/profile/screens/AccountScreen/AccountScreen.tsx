import { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Dialog, Icon, Spinner, Text } from '@medmate/base-components';
import { brand, mint, semantic } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import {
  selectAddresses,
  selectSelectedAddress,
} from '../../../../store/selectors/address.selectors';
import { selectHomeBalance } from '../../../../store/selectors/home.selectors';
import { signOut } from '../../../auth/store/auth.slice';
import { listOrders } from '../../../home/store/cart.thunks';
import { loadWallet } from '../../../home/store/home.slice';
import { accountStats, type AccountStats } from '../../../home/utils/account-stats';
import { rupee } from '../../../home/utils/copy';
import { createPrescriptionApi } from '../../../prescriptions/api/prescription.api';
import { readPermission, type PermissionSnapshot } from '../../../../services/permissions';
import { formatSignedInPhone } from '../../../../utils/phone';
import { deleteProfile, loadPrivacy, loadProfile } from '../../store/profile.slice';
import { ProfileMark } from '../../components/ProfileMark';
import { accountStyles as styles } from '../../components/account.styles';
import { AccountGroup, AccountRow, RowDivider } from '../../components/AccountRow';
import {
  addYourName,
  accountBack,
  accountGroup,
  accountTitle,
  addressesGroup,
  addressCount,
  consultation,
  consultationDetail,
  deleteAccount,
  deleteDetail,
  deleteMessage,
  deleteTitle,
  deliveredStat,
  dosageDetail,
  dosageReminder,
  editProfile,
  familyDetail,
  familyMembers,
  healthGroup,
  helpDetail,
  helpGroup,
  helpRow,
  keepAccount,
  logOut,
  logOutDetail,
  logOutMessage,
  logOutTitle,
  allowedLabel,
  askMeLabel,
  medmateMoney,
  myMedicineRequests,
  myOrders,
  myOrdersDetail,
  myPrescriptions,
  notificationsRow,
  offersAndCoupons,
  offersDetail,
  ordersAndSavings,
  ordersStat,
  partnerDetail,
  partnerRow,
  paymentsAndRefunds,
  prescriptionsDetail,
  prescriptionsStat,
  privacyDetail,
  privacyPolicy,
  privacyRow,
  profileComplete,
  profileLoadFailed,
  referAndEarn,
  referDetail,
  requestsDetail,
  savedAddresses,
  settingsGroup,
  staySignedIn,
  termsAndConditions,
  tryProfileAgain,
  useAtCheckout,
  verifiedLabel,
} from '../../utils/copy';
import { completion, completionHint, devicePermissionOn, shownError } from '../../utils/profile';

const emptyStats: AccountStats = { orders: 0, delivered: 0, inProgress: 0, prescriptions: 0 };

export type AccountAction =
  | 'edit'
  | 'checkout'
  | 'orders'
  | 'offers'
  | 'refer'
  | 'prescriptions'
  | 'requests'
  | 'dosage'
  | 'family'
  | 'consultation'
  | 'addresses'
  | 'notifications'
  | 'privacy'
  | 'help'
  | 'terms'
  | 'policy'
  | 'payments'
  | 'partner';

export function AccountScreen({
  onBack,
  onOpen,
}: {
  onBack: () => void;
  onOpen: (action: AccountAction) => void;
}) {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const profile = useAppSelector((state) => state.profile.profile);
  const status = useAppSelector((state) => state.profile.status);
  const error = useAppSelector((state) => state.profile.error);
  const balance = useAppSelector(selectHomeBalance);
  const addresses = useAppSelector(selectAddresses);
  const selected = useAppSelector(selectSelectedAddress);
  const privacy = useAppSelector((state) => state.profile.privacy);
  const prescriptionApi = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [notifications, setNotifications] = useState<PermissionSnapshot | undefined>(undefined);
  const [confirm, setConfirm] = useState<'logout' | 'delete' | null>(null);
  const [stats, setStats] = useState<AccountStats>(emptyStats);
  const notificationLine = devicePermissionOn(
    notifications,
    privacy?.permissions.notifications === true,
  )
    ? allowedLabel
    : askMeLabel;
  const ordersLine = myOrdersDetail(stats.orders, stats.inProgress);

  useEffect(() => {
    let active = true;
    async function refreshNotifications() {
      const next = await readPermission('notifications');
      if (active) setNotifications(next);
    }
    async function refreshStats() {
      const token = session?.accessToken;
      if (!token) {
        setStats(emptyStats);
        return;
      }
      const [ordersResult, uploads] = await Promise.all([
        dispatch(listOrders()),
        prescriptionApi.list(token).catch(() => []),
      ]);
      if (!active) return;
      const orders = listOrders.fulfilled.match(ordersResult) ? ordersResult.payload.orders : [];
      setStats(accountStats(orders, uploads.length));
    }
    void dispatch(loadProfile());
    void dispatch(loadWallet());
    void dispatch(loadPrivacy());
    void refreshNotifications();
    void refreshStats();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshNotifications();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [dispatch, prescriptionApi, session?.accessToken]);

  const name = profile?.displayName || session?.account.displayName || '';
  const phone = session?.account.phone ?? '';
  const shown = completion(profile ?? emptyProfile(name));
  const addressLine = addressCount(addresses.length, selected ? label(selected.label) : null);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" backgroundColor={brand.forest} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={[styles.zone, { paddingTop: insets.top }]}>
          <View style={styles.bar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={accountBack}
              onPress={onBack}
              style={styles.back}
            >
              <Icon name="chev-l" size={18} color={semantic.textOnBrand} />
            </Pressable>
            <Text variant="headline" color={semantic.textOnBrand} style={styles.title}>
              {accountTitle}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={notificationsRow}
              onPress={() => onOpen('notifications')}
              style={styles.notify}
            >
              <View style={styles.notifyOrb}>
                <Icon name="bell" size={16} color={semantic.textOnBrand} />
              </View>
            </Pressable>
          </View>
          <View style={styles.headerCopy}>
            <View style={styles.identity}>
              <View style={styles.avatar}>
                <ProfileMark name={name} variant="title2" iconSize={28} />
              </View>
              <View style={styles.identityCopy}>
                {name ? (
                  <Text variant="title2" color={semantic.textOnBrand}>
                    {name}
                  </Text>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={addYourName}
                    onPress={() => onOpen('edit')}
                  >
                    <Text variant="title2" color={semantic.textOnBrand}>
                      {addYourName}
                    </Text>
                  </Pressable>
                )}
                <View style={styles.phoneRow}>
                  <Text variant="footnote" color={mint[200]}>
                    {formatSignedInPhone(phone)}
                  </Text>
                  <Icon name="check" size={14} color={brand.gold} />
                  <Text variant="caption1" color={brand.gold}>
                    {verifiedLabel}
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={editProfile}
                onPress={() => onOpen('edit')}
                style={styles.edit}
              >
                <Text variant="footnoteEmphasized" color={semantic.textOnBrand}>
                  {editProfile}
                </Text>
              </Pressable>
            </View>
          </View>
          <View style={styles.statsCard}>
            <Stat value={stats.orders} label={ordersStat} onPress={() => onOpen('orders')} />
            <View style={styles.rule} />
            <Stat value={stats.delivered} label={deliveredStat} />
            <View style={styles.rule} />
            <Stat
              value={stats.prescriptions}
              label={prescriptionsStat}
              onPress={() => onOpen('prescriptions')}
            />
          </View>
        </View>
        <View style={styles.body}>
          {status === 'failed' ? (
            <View style={styles.card}>
              <Text variant="footnote">{shownError(error, profileLoadFailed)}</Text>
              <Button
                label={tryProfileAgain}
                tone="gold"
                onPress={() => void dispatch(loadProfile())}
              />
            </View>
          ) : null}
          {status === 'loading' && profile === null ? <Spinner label={accountTitle} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={profileComplete(shown.percent)}
            onPress={() => onOpen('edit')}
            style={styles.card}
          >
            <View style={styles.row}>
              <View style={styles.tile}>
                <Icon name="user" size={18} color={brand.green} />
              </View>
              <View style={styles.rowCopy}>
                <Text variant="subheadlineEmphasized">{profileComplete(shown.percent)}</Text>
                <Text variant="caption1" color={semantic.textMuted}>
                  {completionHint(shown.missing)}
                </Text>
              </View>
              <Text variant="footnoteEmphasized" color={brand.green}>
                {editProfile}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${shown.percent}%` }]} />
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={useAtCheckout}
            onPress={() => onOpen('checkout')}
            style={styles.money}
          >
            <View style={styles.moneyIcon}>
              <Icon name="wallet" size={20} color={brand.gold} />
            </View>
            <View style={styles.rowCopy}>
              <Text variant="eyebrow" color={brand.forest}>
                {medmateMoney}
              </Text>
              <Text variant="title1" color={brand.forest}>
                {balance === null ? rupee(0) : rupee(balance)}
              </Text>
            </View>
            <Text variant="footnoteEmphasized" color={brand.forest}>
              {useAtCheckout}
            </Text>
            <Icon name="chev-r" size={14} color={brand.forest} />
          </Pressable>
          <AccountGroup title={ordersAndSavings}>
            <AccountRow
              title={myOrders}
              subtitle={ordersLine}
              icon="bag"
              onPress={() => onOpen('orders')}
            />
            <RowDivider />
            <AccountRow
              title={offersAndCoupons}
              subtitle={offersDetail}
              icon="percent"
              onPress={() => onOpen('offers')}
            />
            <RowDivider />
            <AccountRow
              title={referAndEarn}
              subtitle={referDetail}
              icon="gift"
              onPress={() => onOpen('refer')}
            />
          </AccountGroup>
          <AccountGroup title={healthGroup}>
            <AccountRow
              title={myPrescriptions}
              subtitle={prescriptionsDetail}
              icon="image"
              onPress={() => onOpen('prescriptions')}
            />
            <RowDivider />
            <AccountRow
              title={myMedicineRequests}
              subtitle={requestsDetail}
              icon="search"
              onPress={() => onOpen('requests')}
            />
            <RowDivider />
            <AccountRow
              title={dosageReminder}
              subtitle={dosageDetail}
              icon="pill"
              onPress={() => onOpen('dosage')}
            />
            <RowDivider />
            <AccountRow
              title={familyMembers}
              subtitle={familyDetail}
              icon="heart"
              onPress={() => onOpen('family')}
            />
            <RowDivider />
            <AccountRow
              title={consultation}
              subtitle={consultationDetail}
              icon="steth"
              onPress={() => onOpen('consultation')}
            />
          </AccountGroup>
          <AccountGroup title={addressesGroup}>
            <AccountRow
              title={savedAddresses}
              subtitle={addressLine}
              icon="pin"
              onPress={() => onOpen('addresses')}
            />
          </AccountGroup>
          <AccountGroup title={settingsGroup}>
            <AccountRow
              title={notificationsRow}
              subtitle={notificationLine}
              icon="bell"
              onPress={() => onOpen('notifications')}
            />
            <RowDivider />
            <AccountRow
              title={privacyRow}
              subtitle={privacyDetail}
              icon="shield"
              onPress={() => onOpen('privacy')}
            />
          </AccountGroup>
          <AccountGroup title={helpGroup}>
            <AccountRow
              title={helpRow}
              subtitle={helpDetail}
              icon="help"
              onPress={() => onOpen('help')}
            />
            <RowDivider />
            <AccountRow title={privacyPolicy} icon="shield" onPress={() => onOpen('policy')} />
            <RowDivider />
            <AccountRow title={termsAndConditions} icon="info" onPress={() => onOpen('terms')} />
            <RowDivider />
            <AccountRow title={paymentsAndRefunds} icon="card" onPress={() => onOpen('payments')} />
            <RowDivider />
            <AccountRow
              title={partnerRow}
              subtitle={partnerDetail}
              icon="store"
              onPress={() => onOpen('partner')}
            />
          </AccountGroup>
          <AccountGroup title={accountGroup}>
            <AccountRow
              title={logOut}
              subtitle={logOutDetail}
              icon="logout"
              danger
              onPress={() => setConfirm('logout')}
            />
            <RowDivider />
            <AccountRow
              title={deleteAccount}
              subtitle={deleteDetail}
              icon="trash"
              danger
              onPress={() => setConfirm('delete')}
            />
          </AccountGroup>
        </View>
      </ScrollView>
      <Dialog
        visible={confirm === 'logout'}
        tone="danger"
        icon="logout"
        title={logOutTitle}
        message={logOutMessage}
        confirmLabel={logOut}
        cancelLabel={staySignedIn}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          void dispatch(signOut());
        }}
      />
      <Dialog
        visible={confirm === 'delete'}
        tone="danger"
        icon="trash"
        title={deleteTitle}
        message={deleteMessage}
        confirmLabel={deleteAccount}
        cancelLabel={keepAccount}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          void dispatch(deleteProfile());
        }}
      />
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}

function Stat({ value, label, onPress }: { value: number; label: string; onPress?: () => void }) {
  const accessibilityLabel = `${value} ${label}`;
  const content = (
    <>
      <Text variant="title2">{String(value)}</Text>
      <Text variant="caption1" color={semantic.textMuted}>
        {label}
      </Text>
    </>
  );
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={styles.stat}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View accessibilityLabel={accessibilityLabel} style={styles.stat}>
      {content}
    </View>
  );
}

function emptyProfile(displayName: string) {
  return {
    displayName,
    email: null,
    birthday: null,
    gender: null,
    bloodGroup: null,
    allergies: [],
    allergyNote: null,
    emergencyName: null,
    emergencyPhone: null,
  };
}

function label(value: string): string {
  if (value.length === 0) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}
