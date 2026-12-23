import { View } from 'react-native';
import { Icon, Text, type IconName, useTheme, Pressable } from '@medmate/base-components';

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
import { CartSection } from './CartSection';
import { useCartScreenStyles } from './CartScreen.styles';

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
  const styles = useCartScreenStyles();
  const { semantic } = useTheme();
  const note = address?.riderNote?.trim() || '';
  const noteLabel = note ? cartRiderNoteSet : cartRiderNote;

  return (
    <CartSection title={cartDeliverTo} icon="pin" action={cartChangeAddress} onAction={onChange}>
      {address ? (
        <>
          <View style={styles.addressRow}>
            <View style={styles.addressIcon}>
              <Icon name={labelIcon(address.label)} size={18} color={semantic.textBrand} />
            </View>
            <View style={styles.addressCopy}>
              <Text variant="cardName">{addressLabel(address.label)}</Text>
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
            <Icon name="edit" size={14} color={semantic.textAccent} />
            <Text
              variant="controlSmall"
              color={semantic.textAccentStrong}
              numberOfLines={1}
              style={{ flex: 1 }}
            >
              {note || cartRiderNote}
            </Text>
            <Icon name="chev-d" size={14} color={semantic.textAccent} />
          </Pressable>
        </>
      ) : (
        <Text variant="footnote" color={semantic.textMuted}>
          {cartNoAddress}
        </Text>
      )}
    </CartSection>
  );
}
