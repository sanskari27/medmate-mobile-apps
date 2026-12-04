export function perOrderValue(amount: number | null): string {
  return amount === null ? '-' : `from ₹${amount}`;
}

export function perKmNote(amount: number | null): string {
  const money = amount === null ? '-' : `₹${amount}`;
  return `+ ${money}/km after 2 km, extra pickups, waiting, rain`;
}

export function dailyBonusValue(amount: number | null): string {
  return amount === null ? '-' : `up to ₹${amount}`;
}
