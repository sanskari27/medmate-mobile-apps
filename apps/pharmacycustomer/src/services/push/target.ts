export type PushData = Record<string, string>;

export type CustomerPushTarget =
  | { screen: 'order'; id: string }
  | { screen: 'prescription'; id: string }
  | { screen: 'medicine_request' };

export function customerPushTarget(data: PushData | undefined): CustomerPushTarget | null {
  const type = data?.type;
  const id = data?.id ?? '';
  if (type === 'order') {
    if (!id) return null;
    return { screen: 'order', id };
  }
  if (type === 'prescription') {
    if (!id) return null;
    return { screen: 'prescription', id };
  }
  if (type === 'medicine_request') return { screen: 'medicine_request' };
  return null;
}

export type PushNavigation = {
  navigate(screen: string, params?: object): void;
};

export function openCustomerPush(navigation: PushNavigation, target: CustomerPushTarget): void {
  if (target.screen === 'order') {
    navigation.navigate('OrderDetails', { orderId: target.id });
    return;
  }
  if (target.screen === 'prescription') {
    navigation.navigate('PrescriptionDetail', { uploadId: target.id, purpose: 'library' });
    return;
  }
  navigation.navigate('MedicineRequests');
}

export function pushPlatform(os: string): 'IOS' | 'ANDROID' {
  return os === 'ios' ? 'IOS' : 'ANDROID';
}
