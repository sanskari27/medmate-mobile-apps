import { Linking } from 'react-native';

import { shouldConfirmReturnUrl } from '../../features/home/utils/payment-flow';

export function listenPaymentReturn(
  orderId: string,
  cashfreeOrderId: string | null | undefined,
  onReturn: () => void,
): () => void {
  const sub = Linking.addEventListener('url', ({ url }) => {
    if (shouldConfirmReturnUrl(url, orderId, cashfreeOrderId)) {
      onReturn();
    }
  });
  return () => sub.remove();
}
