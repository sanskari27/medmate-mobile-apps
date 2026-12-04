export const dashboardTitle = 'Dashboard';

export const dashboardReady = 'You are cleared to deliver.';

export function dashboardGreeting(name: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return dashboardReady;
  return `${trimmed}, you are cleared to deliver.`;
}

export const dashboardBody = 'New orders show up here once a pharmacy assigns one.';

export const emptyOrdersTitle = 'No orders yet';

export const emptyOrdersBody = 'Stay nearby. The next delivery will land on this screen.';
