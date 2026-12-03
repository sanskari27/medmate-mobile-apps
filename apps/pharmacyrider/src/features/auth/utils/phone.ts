export function nationalDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10);
}

/** Indian mobile numbers, the same rule as pharmacy-server `PhoneNumbers`. */
export function isIndianMobile(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export function formatNational(digits: string): string {
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)} ${digits.slice(5)}`;
}
