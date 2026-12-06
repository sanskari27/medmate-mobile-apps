/** iOS 17 rejects a raw "+" when it builds the URL for Linking.openURL. */
export function phoneTel(phone: string | null): string | null {
  if (!phone) return null;
  const compact = phone.replace(/[^\d+]/g, '');
  const digits = compact.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  return `tel:${encodeURIComponent(`+${digits}`)}`;
}
