export const dashboardTitle = 'Dashboard';

export const homeTab = 'Home';

export const ordersTab = 'Orders';

export const earningTab = 'Earning';

export const accountTab = 'Account';

export const riderTabCount = 4;

export const dashboardReady = 'You are cleared to deliver.';

export function dashboardGreeting(name: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return dashboardReady;
  return `${trimmed}, you are cleared to deliver.`;
}

export const dashboardBody = 'New orders show up on Orders once a pharmacy assigns one.';

export const homeCardTitle = 'Ready to deliver';

export const ordersIntro = 'Deliveries a pharmacy assigns to you.';

export const emptyOrdersTitle = 'No orders yet';

export const emptyOrdersBody = 'Stay nearby. The next delivery will land on this screen.';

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
