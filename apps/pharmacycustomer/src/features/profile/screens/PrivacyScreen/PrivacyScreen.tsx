import { useEffect, useState } from 'react';
import { AppState, Switch, View } from 'react-native';
import { Dialog, Icon, Text, type IconName, useTheme, Pressable } from '@medmate/base-components';

import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { selectAddresses } from '../../../../store/selectors/address.selectors';
import { formatSignedInPhone } from '../../../../utils/phone';
import { AccountFrame } from '../../components/AccountFrame';
import { AccountGroup, AccountRow, RowDivider } from '../../components/AccountRow';
import { useAccountStyles } from '../../components/account.styles';
import {
  applyPermissionChoice,
  readPermission,
  type DevicePermission,
  type PermissionSnapshot,
} from '../../../../services/permissions';
import { deleteProfile, loadPrivacy, savePrivacy } from '../../store/profile.slice';
import type { ConsentId, PrivacySettings } from '../../types/profile';
import {
  allowedLabel,
  askMeLabel,
  consentNote,
  correctDetail,
  correctDetails,
  deleteAccount,
  deleteAccountRow,
  deleteDetail,
  deleteMessage,
  deleteTitle,
  devicePermissions,
  heldAddresses,
  heldFamily,
  heldMobile,
  heldPrescription,
  heldProfile,
  heldSaved,
  heldSchedule,
  permissionNote,
  privacyHeadline,
  privacyIntro,
  privacyPolicy,
  privacyTitle,
  termsAndConditions,
  whatAccountHolds,
  keepAccount,
  yourConsents,
  yourData,
} from '../../utils/copy';
import { completion, devicePermissionOn } from '../../utils/profile';

const permissions: { id: DevicePermission; title: string; detail: string; icon: IconName }[] = [
  {
    id: 'location',
    title: 'Location',
    detail: 'Finds pharmacies near you. Only while the app is open.',
    icon: 'pin',
  },
  {
    id: 'notifications',
    title: 'Notifications',
    detail: 'Dose reminders at the set time, even when MedMate is closed',
    icon: 'bell',
  },
  {
    id: 'camera',
    title: 'Camera',
    detail: 'Only when you photograph a prescription',
    icon: 'camera',
  },
];

const consents = [
  {
    id: 'health',
    title: 'Health information',
    detail:
      'Prescriptions, medicines, schedule and family health details. Used to fill orders, never for ads.',
    icon: 'image' as const,
  },
  {
    id: 'usage',
    title: 'Usage and activity',
    detail: 'Screens opened, searches and crash reports. Helps us fix and improve the app.',
    icon: 'star' as const,
  },
  {
    id: 'offers',
    title: 'Offers and reminders',
    detail: 'Deals and refill nudges. Order updates come either way.',
    icon: 'bell' as const,
  },
  {
    id: 'payments',
    title: 'Payments',
    detail: 'Cash on Delivery for now. MedMate never stores card numbers, CVV or UPI PIN.',
    icon: 'card' as const,
  },
];

export function PrivacyScreen({
  onBack,
  onEdit,
  onPolicy,
  onTerms,
}: {
  onBack: () => void;
  onEdit: () => void;
  onPolicy: () => void;
  onTerms: () => void;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const profile = useAppSelector((state) => state.profile.profile);
  const addresses = useAppSelector(selectAddresses);
  const privacy = useAppSelector((state) => state.profile.privacy);
  const [device, setDevice] = useState<Partial<Record<DevicePermission, PermissionSnapshot>>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const settings = privacy ?? blankPrivacy;
  const filled = profile ? completion(profile) : null;
  const profileLine = filled
    ? `${Math.round((filled.percent / 100) * 6)} of 6 filled`
    : 'Not loaded';

  useEffect(() => {
    let active = true;
    async function refresh() {
      const next: Partial<Record<DevicePermission, PermissionSnapshot>> = {};
      for (const item of permissions) next[item.id] = await readPermission(item.id);
      if (active) setDevice(next);
    }
    void dispatch(loadPrivacy());
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [dispatch]);

  return (
    <AccountFrame
      title={privacyTitle}
      onBack={onBack}
      header={
        <View style={styles.headerCopy}>
          <Text variant="title1" color={semantic.textOnBrand}>
            {privacyHeadline}
          </Text>
          <Text variant="footnote" color={semantic.textOnBrand}>
            {privacyIntro}
          </Text>
        </View>
      }
    >
      <AccountGroup title={devicePermissions}>
        {permissions.map((item, index) => (
          <View key={item.id}>
            {index > 0 ? <RowDivider /> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.title}
              onPress={() => {
                void applyPermissionChoice(item.id, device[item.id]).then((next) => {
                  setDevice((current) => ({ ...current, [item.id]: next }));
                  if (!next.known) return;
                  void dispatch(
                    savePrivacy({
                      ...settings,
                      permissions: {
                        ...settings.permissions,
                        [item.id]: next.status === 'granted',
                      },
                    }),
                  );
                });
              }}
              style={styles.accountRow}
            >
              <View style={styles.tile}>
                <Icon name={item.icon} size={16} color={semantic.textAccent} />
              </View>
              <View style={styles.rowCopy}>
                <Text variant="subheadlineEmphasized">{item.title}</Text>
                <Text variant="caption1" color={semantic.textMuted}>
                  {item.detail}
                </Text>
              </View>
              <Text
                variant="tag"
                color={
                  devicePermissionOn(device[item.id], settings.permissions[item.id])
                    ? semantic.textAccent
                    : semantic.text
                }
              >
                {devicePermissionOn(device[item.id], settings.permissions[item.id])
                  ? allowedLabel
                  : askMeLabel}
              </Text>
            </Pressable>
          </View>
        ))}
      </AccountGroup>
      <Text variant="caption1" color={semantic.textMuted}>
        {permissionNote}
      </Text>
      <AccountGroup title={yourConsents}>
        {consents.map((item, index) => (
          <View key={item.id}>
            {index > 0 ? <RowDivider /> : null}
            <View style={styles.accountRow}>
              <View style={styles.tile}>
                <Icon name={item.icon} size={16} color={semantic.textAccent} />
              </View>
              <View style={styles.rowCopy}>
                <Text variant="subheadlineEmphasized">{item.title}</Text>
                <Text variant="caption1" color={semantic.textMuted}>
                  {item.detail}
                </Text>
              </View>
              <Switch
                accessibilityLabel={`${item.title} consent`}
                value={settings.consents[item.id as ConsentId] === true}
                onValueChange={(value) =>
                  void dispatch(
                    savePrivacy({
                      ...settings,
                      consents: { ...settings.consents, [item.id]: value },
                    }),
                  )
                }
                trackColor={{ false: semantic.borderStrong, true: semantic.action }}
                thumbColor={semantic.textOnBrand}
              />
            </View>
          </View>
        ))}
      </AccountGroup>
      <Text variant="caption1" color={semantic.textMuted}>
        {consentNote}
      </Text>
      <AccountGroup title={whatAccountHolds}>
        <Held
          title={heldMobile}
          value={formatSignedInPhone(session?.account.phone ?? '')}
          icon="phone"
        />
        <RowDivider />
        <Held title={heldProfile} value={profileLine} icon="user" />
        <RowDivider />
        <Held
          title={heldAddresses}
          value={countLabel(addresses.length, 'address', 'addresses')}
          icon="pin"
        />
        <RowDivider />
        <Held title={heldPrescription} value="On your account" icon="image" />
        <RowDivider />
        <Held title={heldFamily} value="On your account" icon="heart" />
        <RowDivider />
        <Held title={heldSchedule} value="On your account" icon="pill" />
      </AccountGroup>
      <Text variant="caption1" color={semantic.textMuted}>
        {heldSaved}
      </Text>
      <AccountGroup title={yourData}>
        <AccountRow title={correctDetails} subtitle={correctDetail} icon="edit" onPress={onEdit} />
        <RowDivider />
        <AccountRow title={privacyPolicy} icon="shield" onPress={onPolicy} />
        <RowDivider />
        <AccountRow title={termsAndConditions} icon="info" onPress={onTerms} />
        <RowDivider />
        <AccountRow
          title={deleteAccountRow}
          subtitle={deleteDetail}
          icon="trash"
          danger
          onPress={() => setConfirmDelete(true)}
        />
      </AccountGroup>
      <Dialog
        visible={confirmDelete}
        tone="danger"
        icon="trash"
        title={deleteTitle}
        message={deleteMessage}
        confirmLabel={deleteAccount}
        cancelLabel={keepAccount}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          void dispatch(deleteProfile());
        }}
      />
    </AccountFrame>
  );
}

const blankPrivacy: PrivacySettings = {
  permissions: {
    location: false,
    notifications: false,
    camera: false,
  },
  consents: { health: false, usage: false, offers: false, payments: false },
};

function countLabel(count: number, singular: string, plural: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

function Held({ title, value, icon }: { title: string; value: string; icon: IconName }) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.accountRow}>
      <Icon name={icon} size={18} color={semantic.textAccent} />
      <Text variant="subheadline" style={{ flex: 1 }}>
        {title}
      </Text>
      <Text variant="footnoteEmphasized">{value}</Text>
    </View>
  );
}
