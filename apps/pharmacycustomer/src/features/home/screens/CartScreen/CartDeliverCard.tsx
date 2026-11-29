import { Pressable, View } from 'react-native';
import { Icon, Text, type IconName } from '@medmate/base-components';
import { brand, gold, semantic } from '@medmate/theme';

import type { Address, AddressLabel } from '../../../address/types/address';
import { addressLabel } from '../../../address/utils/copy';
import { formatSignedInPhone } from '../../../../utils/phone';
import {
  cartChangeAddress,
  cartDeliverTo,
  cartNoAddress,
  cartReceiver,
  cartRiderNote,
  cartRiderNoteSet,
} from '../../utils/copy';
import { cartScreenStyles as styles } from './CartScreen.styles';

export type CartDeliverCardProps = {
  address: Address | null;
  onChange: () => void;
  onNote: () => void;
};

function labelIcon(label: AddressLabel): IconName {
  if (label === 'home') return 'home';
  if (label === 'work') return 'briefcase';
  return 'pin';
}

function addressLine(address: Address): string {
  const street = [address.line1, address.line2].filter(Boolean).join(', ');
  return address.pincode ? `${street} · ${address.pincode}` : street;
}

export function CartDeliverCard({ address, onChange, onNote }: CartDeliverCardProps) {
  const [lead, accent] = cartDeliverTo.split(' ');
  const note = address?.riderNote?.trim() || '';
  const noteLabel = note ? cartRiderNoteSet : cartRiderNote;

  return (
    <View style={styles.stepCard}>
      <View style={styles.stepHead}>
        <View style={styles.stepTitleRow}>
          <View style={styles.stepBadge}>
            <Text variant="caption2" color={gold[300]}>
              2
            </Text>
          </View>
          <Text variant="title3">
            {lead}{' '}
            <Text variant="title3" color={brand.green}>
              {accent}
            </Text>
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cartChangeAddress}
          onPress={onChange}
        >
          <Text variant="callout" color={brand.green}>
            {cartChangeAddress}
          </Text>
        </Pressable>
      </View>

      {address ? (
        <>
          <View style={styles.addressRow}>
            <View style={styles.addressIcon}>
              <Icon name={labelIcon(address.label)} size={18} color={brand.forest} />
            </View>
            <View style={styles.addressCopy}>
              <Text variant="callout">{addressLabel(address.label)}</Text>
              <Text variant="footnote" color={semantic.textMuted}>
                {addressLine(address)}
              </Text>
            </View>
          </View>

          <View style={styles.receiverRow}>
            <Icon name="user" size={14} color={semantic.textMuted} />
            <Text variant="footnote" color={semantic.textMuted} style={{ flex: 1 }}>
              {cartReceiver} <Text variant="footnote">{address.receiverName}</Text>
              {' · '}
              {formatSignedInPhone(address.receiverPhone)}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={noteLabel}
            onPress={onNote}
            style={styles.noteRow}
          >
            <Icon name="edit" size={14} color={brand.green} />
            <Text variant="callout" color={brand.green} numberOfLines={1} style={{ flex: 1 }}>
              {note || cartRiderNote}
            </Text>
            <Icon name="chev-d" size={14} color={brand.green} />
          </Pressable>
        </>
      ) : (
        <Text>{cartNoAddress}</Text>
      )}
    </View>
  );
}
