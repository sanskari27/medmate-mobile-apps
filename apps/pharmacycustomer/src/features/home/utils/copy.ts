export const deliveryWindow = 'Delivery in 32–47 min';
export const searchLabel = 'Search “Vicks VapoRub”';
export const searchScreenTitle = 'Search';
export const searchFieldLabel = 'Search medicines';
export const searchBack = 'Back';
export const searchPrompt = 'Type at least two letters';
export const searchNone = 'Nothing matches that name';
export const searchFailed = 'Something went wrong';
export const searchLoading = 'Searching';
export const profileLabel = 'Profile';
export const profileMark = 'P';
export const walletLabel = 'Wallet';
export const alertsLabel = 'Notifications';
export const offersLabel = 'Offers';
export const sourceEyebrow = "Can't find a medicine?";
export const sourceTitle = "Tell us, we'll try to source it";
export const sourceNote = 'We call back with price and time';
export const sourceAction = 'Request it';

export const homeCategories = ['All', 'Fever & pain', 'Devices', 'Baby', 'Women'] as const;
export type HomeCategory = (typeof homeCategories)[number];

export function emailInitial(email: string | null): string {
  if (email === null) return profileMark;
  const trimmed = email.trim();
  if (trimmed.length === 0) return profileMark;
  return trimmed.charAt(0).toUpperCase();
}

export function rupee(balance: number): string {
  return `₹${balance}`;
}

export function walletAction(balance: number | null): string {
  if (balance === null) return walletLabel;
  return `${walletLabel}, ${rupee(balance)}`;
}

export function placeSummary(label: string, line: string): string {
  const trimmed = line.trim();
  if (trimmed.length === 0) return label;
  return `${label} · ${trimmed}`;
}

export const chooseAddress = 'Choose address';
export const pharmaciesLead = 'Pharmacies';
export const pharmaciesAccent = 'near you';
export const pharmaciesTitle = `${pharmaciesLead} ${pharmaciesAccent}`;
export const seeAllPharmacies = 'See all';
export const fastestLabel = 'Fastest';
export const pharmaciesEmpty = 'No pharmacies nearby';
export const pharmaciesEmptyNote =
  'Licensed stores that deliver to this address will show up here.';
export const pharmaciesNone = 'No matching pharmacies';
export const pharmaciesNoneNote = 'Try another name, area, or filter.';
export const pharmacyFallback = 'Pharmacy';
export const homeLoading = 'Loading home';
export const homeFailed = 'Something went wrong';
export const tryAgain = 'Try again';
export const homeTab = 'Home';
export const cartTitle = 'Cart';
export const dosageTitle = 'Dosage';
export const chatTitle = 'Chat';

export function distanceLabel(km: number): string {
  const rounded = Math.round(km * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text} km`;
}

/** 15 minutes for the first kilometre, then 5 minutes for each further kilometre. */
export function deliveryMinutes(distanceKm: number): number {
  const kilometres = Math.max(1, Math.ceil(distanceKm));
  return 15 + (kilometres - 1) * 5;
}

export function deliveryTimeLabel(distanceKm: number): string {
  return `● ${deliveryMinutes(distanceKm)} min`;
}

export function arrivalLabel(distanceKm: number): string {
  return `${deliveryMinutes(distanceKm)} min`;
}

export const noDeliveryFee = 'No delivery fee';
export const closedLabel = 'Closed';
export const closesSoonLabel = 'Closes soon';
export const nearestToYou = 'Nearest to you';
export const openAllNight = 'Open all night';
export const allHoursTitle = '24×7 pharmacy';
export const visitStore = 'Visit store';
export const allHoursTag = '24×7';
export const pharmacySearchLabel = 'Search pharmacy, area or speciality';
export const under20Label = 'Under 20 min';
export const within1Label = 'Within 1 km';
export const howDeliveryTitle = 'How delivery works';
export const howDeliveryTime =
  'Times shown are Standard delivery. Express, on a dedicated rider, is offered at checkout.';
export const howDeliveryFee = 'Delivery is free within 3 km. Stores beyond 3 km add ₹20.';
export const howDeliveryPartner =
  'Every partner is a licensed pharmacy with a registered pharmacist.';

export function openNowLabel(count: number): string {
  return `Open now ${count}`;
}

export function deliveringCount(count: number): string {
  return `${count} pharmacies delivering to you`;
}

export function deliveryFeeLabel(amount: string): string {
  if (amount === '0.00') return noDeliveryFee;
  const rupees = amount.endsWith('.00') ? amount.slice(0, -3) : amount;
  return `₹${rupees} delivery`;
}

export function clockLabel(hhmm: string): string {
  const hour = Number(hhmm.slice(0, 2));
  const minute = hhmm.slice(3, 5);
  const suffix = hour >= 12 ? 'pm' : 'am';
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  if (minute === '00') return `${twelve} ${suffix}`;
  return `${twelve}:${minute} ${suffix}`;
}

export function hoursLabel(closed: boolean, closesOn: string | null): string {
  if (closed || closesOn === null) return closedLabel;
  return `Open till ${clockLabel(closesOn)}`;
}

export function placeHours(place: string, closed: boolean, closesOn: string | null): string {
  const hours = hoursLabel(closed, closesOn);
  if (place.length === 0) return hours;
  return `${place} · ${hours}`;
}

export function licenceLine(licence: string | null, pharmacist: string | null): string | null {
  const licenceText = licence?.trim() ?? '';
  const pharmacistText = pharmacist?.trim() ?? '';
  const parts: string[] = [];
  if (licenceText.length > 0) parts.push(`Lic. ${licenceText}`);
  if (pharmacistText.length > 0) parts.push(`Pharmacist ${pharmacistText}`);
  if (parts.length === 0) return null;
  return parts.join(' · ');
}

export function namedPlace(name: string, place: string): string {
  if (place.length === 0) return name;
  return `${name} · ${place}`;
}

export function storesDelivering(count: number, fastestMinutes: number | null): string {
  const stores = `${count} licensed stores delivering now`;
  if (fastestMinutes === null) return stores;
  return `${stores} · fastest in ${fastestMinutes} min`;
}
