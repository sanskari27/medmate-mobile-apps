export const homeTab = 'Home';

export const ordersTab = 'Orders';

export const earningTab = 'Earning';

export const accountTab = 'Account';

export const riderTabCount = 4;

export const locationPending = 'Finding your location';

export const locationUnavailable = 'Location unavailable';

export const notificationsLabel = 'Notifications';

export const sosLabel = 'SOS';

export const onlineTitle = 'Online · finding orders';

export const findingOrdersMeta = 'Finding orders near you';

export function onlineFor(elapsedMs: number): string {
  const minutesTotal = Math.max(0, Math.floor(elapsedMs / 60_000));
  const hours = Math.floor(minutesTotal / 60);
  const minutes = minutesTotal % 60;
  if (hours === 0) return `Online for ${minutes}m`;
  return `Online for ${hours}h ${minutes}m`;
}

export const goOfflineLabel = 'Go offline';

export const offlineTitle = 'You are offline';

export const offlineMeta = 'Go online to get orders near you';

export const goOnlineLabel = 'Go online';

export const searchingTitle = 'Looking for orders near you';

export function homeGreeting(name: string | null): string {
  const first = name?.trim().split(/\s+/).filter(Boolean)[0];
  if (!first) return 'Hi';
  return `Hi, ${first}`;
}

export function riderInitials(name: string | null): string {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  const first = parts[0];
  if (!first) return 'R';
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1];
  return `${first[0]}${last[0]}`.toUpperCase();
}

export const ordersIntro = 'Deliveries a pharmacy assigns to you.';

export const emptyOrdersTitle = 'No orders yet';

export const emptyOrdersBody = 'Stay nearby. The next delivery will land on this screen.';

export const newDeliveryReady = 'A new delivery is ready to claim.';

export const rideOfferTitle = 'New delivery';

export const rideOfferApprove = 'Approve';

export const rideOfferDeny = 'Deny';

export function offerDistance(meters: number, seconds: number): string {
  const distance = meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${distance}, ${minutes} min`;
}

export const earningIntro = 'Pay from completed deliveries.';

export const emptyEarningTitle = 'No earnings yet';

export const emptyEarningBody = 'Completed deliveries show the amount you earned.';

export const accountIntro = 'Documents and payout details stay on this profile.';

export const accountFallback = 'Rider profile';

export function accountName(name: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return accountFallback;
  return trimmed;
}
