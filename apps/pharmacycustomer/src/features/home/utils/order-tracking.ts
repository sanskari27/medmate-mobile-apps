import type { CustomerOrder, OrderAddress, OrderPharmacy } from '../types/order-detail';
import { money } from './cart-detail';
import {
  orderTrackingArrivedBody,
  orderTrackingArrivedTitle,
  orderTrackingArriving,
  orderTrackingArrivingBody,
  orderTrackingAtDoor,
  orderTrackingAtPharmacy,
  orderTrackingCallPharmacy,
  orderTrackingCallRider,
  orderTrackingCancelledBody,
  orderTrackingCancelledPill,
  orderTrackingCancelledTitle,
  orderTrackingCollecting,
  orderTrackingCollectingBody,
  orderTrackingConfirmBody,
  orderTrackingConfirmCard,
  orderTrackingConfirmHint,
  orderTrackingDeliveredBody,
  orderTrackingDeliveredTitle,
  orderTrackingDeliverTo,
  orderTrackingDonePill,
  orderTrackingEstimate,
  orderTrackingEyebrowCancelled,
  orderTrackingEyebrowDelivered,
  orderTrackingEyebrowPlaced,
  orderTrackingEyebrowRider,
  orderTrackingEyebrowWay,
  orderTrackingFindingBody,
  orderTrackingFindingCard,
  orderTrackingFindingHint,
  orderTrackingFindingTitle,
  orderTrackingHeadingStore,
  orderTrackingHeadingTo,
  orderTrackingHeadingStoreBody,
  orderTrackingLateBody,
  orderTrackingLateTitle,
  orderTrackingLicence,
  orderTrackingLive,
  orderTrackingMinAway,
  orderTrackingNothingCharged,
  orderTrackingPayLine,
  orderTrackingPharmacist,
  orderTrackingPlacedAt,
  orderTrackingReceiver,
  orderTrackingRefund,
  orderTrackingRunningLate,
  orderTrackingRxBody,
  orderTrackingRxCard,
  orderTrackingRxHint,
  orderTrackingRxTitle,
  orderTrackingStageDelivered,
  orderTrackingStagePacking,
  orderTrackingStagePlaced,
  orderTrackingStageWay,
  orderTrackingWaitingTitle,
  orderTrackingItems,
  orderPlacedShortId,
} from './copy';
import {
  deliveryTypeLabel,
  paymentMethodLabel,
  pharmacyInitials,
  primaryPharmacy,
} from './order-placed';

export type TrackStageKey = 'placed' | 'packing' | 'way' | 'delivered';

export type TrackStage = TrackStageKey | 'cancelled';

export type StageVisual = 'done' | 'current' | 'upcoming';

export type TrackPin = {
  kind: 'pharmacy' | 'home' | 'rider';
  latitude: number;
  longitude: number;
  label: string;
};

export type TrackRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export type TrackingPresentation = {
  stage: TrackStage;
  eyebrow: string;
  title: string;
  body: string;
  minutes: number | null;
  late: boolean;
  statusCard: { title: string; body: string; accent: string | null } | null;
  rider: { subtitle: string; phone: string | null } | null;
  footer: 'cancel' | 'help' | 'reorder';
  pill: string;
  pillTone: 'live' | 'done' | 'cancelled';
  pharmacyName: string;
  initials: string;
  licence: string | null;
  pharmacist: string | null;
  deliverTo: string | null;
  address: string | null;
  receiver: string | null;
  placedLine: string;
  shortId: string;
  itemsLine: string;
  payLine: string;
  callPharmacy: { label: string; url: string } | null;
  callRider: { label: string; url: string } | null;
  storeUrl: string | null;
  pins: TrackPin[];
  route: { latitude: number; longitude: number }[];
  region: TrackRegion;
};

const STAGES: TrackStageKey[] = ['placed', 'packing', 'way', 'delivered'];

export const TRACK_STAGE_LABELS: Record<TrackStageKey, string> = {
  placed: orderTrackingStagePlaced,
  packing: orderTrackingStagePacking,
  way: orderTrackingStageWay,
  delivered: orderTrackingStageDelivered,
};

const FALLBACK_REGION: TrackRegion = {
  latitude: 12.9716,
  longitude: 77.5946,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

type ClipboardModule = { setStringAsync: (value: string) => Promise<unknown> };

function defaultRequire(id: string): ClipboardModule {
  const req = require as (name: string) => ClipboardModule;
  return req(id);
}

export function loadClipboard(
  req: (id: string) => ClipboardModule = defaultRequire,
): ClipboardModule {
  return req('expo-clipboard');
}

export async function copyOrderNumber(
  value: string,
  load: () => ClipboardModule = () => loadClipboard(),
): Promise<boolean> {
  try {
    await load().setStringAsync(value);
    return true;
  } catch {
    return false;
  }
}

export function shownTrackStatus(
  orderStatus: string,
  live: string | null,
  ended: 'delivered' | 'cancelled' | 'expired' | null,
): string {
  if (ended === 'delivered') return 'DELIVERED';
  if (ended === 'cancelled') return 'CANCELLED';
  if (!live || live === orderStatus) return orderStatus;
  if (live === 'DELIVERED' || live === 'CANCELLED') return live;
  if (orderStatus === 'DELIVERED' || orderStatus === 'CANCELLED') return orderStatus;
  const liveRank = trackStage(live);
  const orderRank = trackStage(orderStatus);
  const rank = { placed: 0, packing: 1, way: 2, delivered: 3, cancelled: 4 };
  return rank[liveRank] > rank[orderRank] ? live : orderStatus;
}

export function trackStage(status: string): TrackStage {
  switch (status) {
    case 'RIDER_ASSIGNED':
    case 'RIDER_ARRIVED_PHARMACY':
      return 'packing';
    case 'RIDER_ON_THE_WAY':
    case 'RIDER_ARRIVED_CUSTOMER':
      return 'way';
    case 'DELIVERED':
      return 'delivered';
    case 'CANCELLED':
      return 'cancelled';
    default:
      return 'placed';
  }
}

export function stageVisual(stage: TrackStage, key: TrackStageKey): StageVisual {
  if (stage === 'cancelled') return 'upcoming';
  const current = STAGES.indexOf(stage);
  const index = STAGES.indexOf(key);
  if (index < current) return 'done';
  if (index === current) return 'current';
  return 'upcoming';
}

export function canCancelTrack(status: string): boolean {
  return status === 'PRESCRIPTION_PENDING' || status === 'CONFIRMATION_PENDING';
}

/** Cancelling a paid order moves its payment to REFUNDED. */
export function orderCharged(order: CustomerOrder): boolean {
  return order.payment?.status === 'PAID' || order.payment?.status === 'REFUNDED';
}

export function trackIsLate(order: CustomerOrder, now: number): boolean {
  if (order.status !== 'RIDER_ON_THE_WAY') return false;
  const high = order.eta.minutesHigh;
  if (high == null || high < 0) return false;
  const start = Date.parse(order.createdAt);
  if (Number.isNaN(start)) return false;
  return now >= start + high * 60_000;
}

export function trackMinutes(
  order: CustomerOrder,
  durationSeconds: number | null,
  late: boolean,
): number | null {
  if (order.status !== 'RIDER_ON_THE_WAY' || late) return null;
  if (durationSeconds != null && durationSeconds >= 0) {
    return Math.max(1, Math.round(durationSeconds / 60));
  }
  const low = order.eta.minutesLow;
  const high = order.eta.minutesHigh;
  if (low != null && high != null) return Math.max(1, Math.round((low + high) / 2));
  const single = low ?? high;
  if (single == null || single < 0) return null;
  return Math.max(1, Math.round(single));
}

export function displayPhone(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null;
  const digits = phone.replace(/\D/g, '');
  const local = digits.length >= 10 ? digits.slice(-10) : '';
  if (local.length !== 10) return phone.trim();
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

export function telUrl(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `tel:+${full}`;
}

export function formatTrackClock(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace('AM', 'am')
    .replace('PM', 'pm');
}

export function trackAddress(address: OrderAddress | null): string | null {
  if (!address) return null;
  const bits = [address.line1, address.line2, address.landmark, address.city, address.pincode]
    .map((bit) => bit?.trim() ?? '')
    .filter((bit) => bit.length > 0);
  return bits.length ? bits.join(', ') : null;
}

export function storeMapUrl(pharmacy: OrderPharmacy | null): string | null {
  if (!pharmacy) return null;
  if (pharmacy.latitude != null && pharmacy.longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${pharmacy.latitude},${pharmacy.longitude}`;
  }
  const query = [pharmacy.address, pharmacy.city, pharmacy.name].filter((bit): bit is string =>
    Boolean(bit && bit.trim()),
  );
  if (query.length === 0) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.join(', '))}`;
}

/** Street-level floor. About 450m, tight enough when the rider is near the door. */
const closeDelta = 0.004;
const spanPad = 2;

export function trackRegion(pins: TrackPin[]): TrackRegion {
  const rider = pins.find((pin) => pin.kind === 'rider');
  const home = pins.find((pin) => pin.kind === 'home');
  // The pharmacy can sit across town. Once the rider is out, frame the live leg.
  const focus = rider && home ? [rider, home] : pins;
  if (focus.length === 0) return FALLBACK_REGION;
  const lats = focus.map((pin) => pin.latitude);
  const lngs = focus.map((pin) => pin.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(closeDelta, (maxLat - minLat) * spanPad),
    longitudeDelta: Math.max(closeDelta, (maxLng - minLng) * spanPad),
  };
}

function placeLabel(label: string | null | undefined): string {
  const trimmed = label?.trim();
  if (!trimmed) return 'Home';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function eventAt(order: CustomerOrder, status: string): string | null {
  const match = [...order.events].reverse().find((event) => event.status === status);
  return match?.occurredAt ?? null;
}

function estimate(order: CustomerOrder): string | null {
  const low = order.eta.minutesLow;
  const high = order.eta.minutesHigh;
  if (low == null || high == null) return null;
  return orderTrackingEstimate(deliveryTypeLabel(order.deliveryType), low, high);
}

function headline(
  order: CustomerOrder,
  pharmacy: string,
  place: string,
  minutes: number | null,
  late: boolean,
): {
  eyebrow: string;
  title: string;
  body: string;
  statusCard: TrackingPresentation['statusCard'];
} {
  switch (order.status) {
    case 'PRESCRIPTION_PENDING':
      return {
        eyebrow: orderTrackingEyebrowPlaced,
        title: orderTrackingRxTitle,
        body: orderTrackingRxBody(pharmacy),
        statusCard: {
          title: orderTrackingRxCard,
          body: orderTrackingRxHint,
          accent: estimate(order),
        },
      };
    case 'ASSIGNING_RIDER':
      return {
        eyebrow: orderTrackingEyebrowPlaced,
        title: orderTrackingFindingTitle,
        body: orderTrackingFindingBody(pharmacy),
        statusCard: {
          title: orderTrackingFindingCard(pharmacy),
          body: orderTrackingFindingHint,
          accent: estimate(order),
        },
      };
    case 'RIDER_ASSIGNED':
      return {
        eyebrow: orderTrackingEyebrowRider,
        title: orderTrackingHeadingStore,
        body: orderTrackingHeadingStoreBody(pharmacy),
        statusCard: null,
      };
    case 'RIDER_ARRIVED_PHARMACY':
      return {
        eyebrow: orderTrackingEyebrowRider,
        title: orderTrackingCollecting,
        body: orderTrackingCollectingBody(pharmacy),
        statusCard: null,
      };
    case 'RIDER_ON_THE_WAY': {
      const high = order.eta.minutesHigh;
      if (high != null && late) {
        return {
          eyebrow: orderTrackingEyebrowWay,
          title: orderTrackingLateTitle,
          body: orderTrackingLateBody(order.eta.minutesLow, high),
          statusCard: null,
        };
      }
      return {
        eyebrow: orderTrackingEyebrowWay,
        title: minutes == null ? orderTrackingEyebrowWay : orderTrackingArriving(minutes),
        body: orderTrackingArrivingBody(place),
        statusCard: null,
      };
    }
    case 'RIDER_ARRIVED_CUSTOMER':
      return {
        eyebrow: orderTrackingEyebrowWay,
        title: orderTrackingArrivedTitle,
        body: orderTrackingArrivedBody(place),
        statusCard: null,
      };
    case 'DELIVERED':
      return {
        eyebrow: orderTrackingEyebrowDelivered,
        title: orderTrackingDeliveredTitle,
        body: orderTrackingDeliveredBody(
          formatTrackClock(eventAt(order, 'DELIVERED') ?? order.updatedAt),
        ),
        statusCard: null,
      };
    case 'CANCELLED':
      return {
        eyebrow: orderTrackingEyebrowCancelled,
        title: orderTrackingCancelledTitle,
        body: orderTrackingCancelledBody(
          formatTrackClock(eventAt(order, 'CANCELLED') ?? order.updatedAt),
          orderCharged(order) ? orderTrackingRefund : orderTrackingNothingCharged,
        ),
        statusCard: null,
      };
    default:
      return {
        eyebrow: orderTrackingEyebrowPlaced,
        title: orderTrackingWaitingTitle,
        body: orderTrackingConfirmBody(pharmacy),
        statusCard: {
          title: orderTrackingConfirmCard(pharmacy),
          body: orderTrackingConfirmHint,
          accent: estimate(order),
        },
      };
  }
}

function riderSubtitle(
  order: CustomerOrder,
  minutes: number | null,
  late: boolean,
  pharmacy: string,
  place: string,
): string {
  switch (order.status) {
    case 'RIDER_ARRIVED_PHARMACY':
      return orderTrackingAtPharmacy;
    case 'RIDER_ON_THE_WAY':
      if (late) return orderTrackingRunningLate;
      return minutes == null ? orderTrackingHeadingTo(place) : orderTrackingMinAway(minutes);
    case 'RIDER_ARRIVED_CUSTOMER':
      return orderTrackingAtDoor;
    default:
      return orderTrackingHeadingTo(pharmacy);
  }
}

export function trackingPresentation(
  order: CustomerOrder,
  input: {
    durationSeconds?: number | null;
    now?: number;
    riderPin?: { latitude: number; longitude: number } | null;
  } = {},
): TrackingPresentation {
  const now = input.now ?? Date.now();
  const pharmacy = primaryPharmacy(order);
  const named = pharmacy?.name?.trim() || '';
  const pharmacyName = named || 'Pharmacy';
  const sentenceName = named || 'the pharmacy';
  const place = placeLabel(order.address?.label);
  const late = trackIsLate(order, now);
  const minutes = trackMinutes(order, input.durationSeconds ?? null, late);
  const head = headline(order, sentenceName, place, minutes, late);
  const stage = trackStage(order.status);
  const shortId = orderPlacedShortId(order.id);
  const phone = displayPhone(order.address?.receiverPhone);
  const receiverName = order.address?.receiverName?.trim() ?? '';
  const receiver =
    receiverName && phone ? orderTrackingReceiver(receiverName, phone) : receiverName || phone;
  const address = trackAddress(order.address);
  const count = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const pins: TrackPin[] = [];
  if (pharmacy?.latitude != null && pharmacy.longitude != null) {
    pins.push({
      kind: 'pharmacy',
      latitude: pharmacy.latitude,
      longitude: pharmacy.longitude,
      label: pharmacyInitials(pharmacy.name),
    });
  }
  if (input.riderPin && (stage === 'packing' || stage === 'way')) {
    pins.push({ kind: 'rider', ...input.riderPin, label: '' });
  }
  if (order.address?.latitude != null && order.address.longitude != null) {
    pins.push({
      kind: 'home',
      latitude: order.address.latitude,
      longitude: order.address.longitude,
      label: place,
    });
  }
  const paid = orderCharged(order);
  const riderPhone = telUrl(order.rider?.phone);
  const pharmacyPhone = telUrl(pharmacy?.phone);
  const showRider = stage === 'packing' || stage === 'way';
  return {
    stage,
    eyebrow: head.eyebrow,
    title: head.title,
    body: head.body,
    minutes,
    late,
    statusCard: head.statusCard,
    rider: showRider
      ? {
          subtitle: riderSubtitle(order, minutes, late, sentenceName, place),
          phone: order.rider?.phone ?? null,
        }
      : null,
    footer: canCancelTrack(order.status)
      ? 'cancel'
      : order.status === 'CANCELLED'
        ? 'reorder'
        : 'help',
    pill:
      stage === 'cancelled'
        ? orderTrackingCancelledPill(shortId)
        : stage === 'delivered'
          ? orderTrackingDonePill(shortId)
          : orderTrackingLive(shortId),
    pillTone: stage === 'cancelled' ? 'cancelled' : stage === 'delivered' ? 'done' : 'live',
    pharmacyName,
    initials: pharmacyInitials(pharmacy?.name ?? null),
    licence: pharmacy?.drugLicenceNo ? orderTrackingLicence(pharmacy.drugLicenceNo) : null,
    pharmacist: pharmacy?.pharmacistName ? orderTrackingPharmacist(pharmacy.pharmacistName) : null,
    deliverTo: address ? orderTrackingDeliverTo(place) : null,
    address,
    receiver,
    placedLine: orderTrackingPlacedAt(formatTrackClock(order.createdAt)),
    shortId,
    itemsLine: orderTrackingItems(count, money(order.payable)),
    payLine:
      stage === 'cancelled' && !paid
        ? 'Not charged'
        : orderTrackingPayLine(
            paymentMethodLabel(order.paymentMethod),
            deliveryTypeLabel(order.deliveryType),
          ),
    callPharmacy: pharmacyPhone
      ? { label: orderTrackingCallPharmacy(pharmacyName), url: pharmacyPhone }
      : null,
    callRider: riderPhone ? { label: orderTrackingCallRider, url: riderPhone } : null,
    storeUrl: storeMapUrl(pharmacy),
    pins,
    route: pins.map((pin) => ({ latitude: pin.latitude, longitude: pin.longitude })),
    region: trackRegion(pins),
  };
}
