import { Icon, Text, useTheme } from '@medmate/base-components';
import { View } from 'react-native';

import { orderDeliveryPinBody, orderDeliveryPinTitle } from '../../utils/copy';
import { useDeliveryPinStyles } from './DeliveryPinCard.styles';

const deliveryPinPattern = /^\d{4}$/;

export function deliveryPin(code: string | null | undefined): string | null {
  if (!code || !deliveryPinPattern.test(code)) return null;
  return code;
}

export function DeliveryPinCard({ code }: { code: string | null | undefined }) {
  const styles = useDeliveryPinStyles();
  const { semantic } = useTheme();
  const pin = deliveryPin(code);
  if (!pin) return null;
  const digits = pin.split('');
  return (
    <View accessibilityLabel={`${orderDeliveryPinTitle} ${digits.join(' ')}`} style={styles.card}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <Icon name="shield" size={20} color={semantic.textAccent} />
        </View>
        <View style={styles.copy}>
          <Text variant="subheadlineEmphasized">{orderDeliveryPinTitle}</Text>
          <Text variant="caption1" color={semantic.textMuted}>
            {orderDeliveryPinBody}
          </Text>
        </View>
      </View>
      <View style={styles.digits}>
        {digits.map((digit, index) => (
          <View key={`${digit}-${index}`} style={styles.digit}>
            <Text variant="title2" style={styles.value}>
              {digit}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
