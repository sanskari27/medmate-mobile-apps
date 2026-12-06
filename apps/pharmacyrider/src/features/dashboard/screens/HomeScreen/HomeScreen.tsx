import { Gradient, Icon, Text } from '@medmate/base-components';
import { brand, mint, semantic, spacing } from '@medmate/theme';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { errorDetail } from '../../../../services/api/problem';
import {
  readCurrentPin,
  readRiderFix,
  type CurrentPin,
} from '../../../../services/location/current-pin';
import { createLocationApi, type LocationApi } from '../../../../services/location/location.api';
import {
  startDutyBackground,
  stopDutyBackground,
  subscribeDutyOffline,
} from '../../../../services/duty/background';
import {
  interruptibleSleep,
  runLocationPings,
  type PingSignal,
} from '../../../../services/location/pings';
import { createRideOfferApi, type RideOfferApi } from '../../../../services/ride-offer/api';
import { runRideOfferPoll } from '../../../../services/ride-offer/poll';
import { publishRideOffer } from '../../../../services/ride-offer/state';
import { readPlaceLine } from '../../../../services/location/place';
import { secureDutySince, type DutySinceStore } from '../../../../services/storage/duty-since';
import { subscribeActiveRide } from '../../active-ride';
import { createRiderOrdersApi, type ActiveRide, type RiderOrdersApi } from '../../api/orders.api';
import { createPresenceApi, type Presence, type PresenceApi } from '../../api/presence.api';
import { ActiveOrderCard } from '../../components/ActiveOrderCard/ActiveOrderCard';
import { useRiderName } from '../../rider-name';
import {
  findingOrdersMeta,
  goOfflineLabel,
  goOnlineLabel,
  homeGreeting,
  locationPending,
  locationUnavailable,
  notificationsLabel,
  offlineMeta,
  offlineTitle,
  onlineFor,
  onlineTitle,
  rideInProgressAlert,
  riderInitials,
  searchingTitle,
  sosLabel,
} from '../../utils/copy';
import { dialEmergency } from '../../utils/sos';
import { useMinuteNow } from '../../utils/useMinuteNow';
import { headerContentInset, homeStyles as styles } from './HomeScreen.styles';
import { homeMapCenter, OrderSearchMap } from './OrderSearchMap';
import { PowerMark } from './PowerMark';

export type HomeScreenProps = {
  online?: boolean;
  token?: string;
  presence?: PresenceApi;
  dutySince?: DutySinceStore;
  locations?: LocationApi;
  rideOffers?: RideOfferApi;
  orders?: RiderOrdersApi;
  reload?: number;
  onOpenOrder?: (orderId: string) => void;
  emergencyPhone?: string | null;
  openUrl?: (url: string) => Promise<unknown>;
};

export function pressedFace(base: ViewStyle, pressed: boolean): StyleProp<ViewStyle> {
  return [base, { opacity: pressed ? 0.72 : 1 }];
}

export function dutyFace(online: boolean, pressed: boolean): StyleProp<ViewStyle> {
  const face = online ? styles.onlineButton : styles.offlineButton;
  return [face, { opacity: pressed ? 0.72 : 1 }];
}

function DutyMark({ online }: { online: boolean }) {
  return (
    <View style={styles.mark}>
      {online ? <View style={styles.halo} /> : null}
      <View style={online ? styles.core : styles.dotOffline} />
    </View>
  );
}

export function HomeScreen({
  online = false,
  token = '',
  presence,
  dutySince,
  locations,
  rideOffers,
  orders,
  reload = 0,
  onOpenOrder,
  emergencyPhone = null,
  openUrl = (url: string) => Linking.openURL(url),
}: HomeScreenProps) {
  const name = useRiderName();
  const insets = useSafeAreaInsets();
  const api = useMemo(() => presence ?? createPresenceApi(configuredApiBaseUrl()), [presence]);
  const fixes = useMemo(() => locations ?? createLocationApi(configuredApiBaseUrl()), [locations]);
  const offers = useMemo(
    () => rideOffers ?? createRideOfferApi(configuredApiBaseUrl()),
    [rideOffers],
  );
  const riderOrders = useMemo(
    () => orders ?? createRiderOrdersApi(configuredApiBaseUrl()),
    [orders],
  );
  const clock = dutySince ?? secureDutySince;
  const [duty, setDuty] = useState(online);
  const [since, setSince] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [dutyError, setDutyError] = useState<string | null>(null);
  const [center, setCenter] = useState<CurrentPin>(homeMapCenter);
  const [address, setAddress] = useState(locationPending);
  const [held, setHeld] = useState<'bell' | 'sos' | 'duty' | null>(null);
  const [ride, setRide] = useState<ActiveRide | null>(null);
  const [ridePulse, setRidePulse] = useState(0);
  const active = useRef(true);
  const ready = useRef<Promise<void>>(Promise.resolve());
  const now = useMinuteNow(duty && since != null);
  const dutyMeta = duty
    ? since == null
      ? findingOrdersMeta
      : onlineFor(now - since)
    : offlineMeta;

  useEffect(() => {
    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => subscribeActiveRide(() => setRidePulse((value) => value + 1)), []);

  useEffect(() => {
    if (!token) {
      setRide(null);
      return undefined;
    }
    let stop = false;
    void riderOrders
      .active(token)
      .then((next) => {
        if (!stop) setRide(next);
      })
      .catch(() => undefined);
    return () => {
      stop = true;
    };
  }, [reload, ridePulse, riderOrders, token]);

  useEffect(() => {
    let stop = false;
    ready.current = (async () => {
      try {
        if (!online) {
          await clock.clear();
          return;
        }
        const saved = await clock.read();
        if (stop || saved == null) return;
        setSince(saved);
      } catch {
        return;
      }
    })();
    return () => {
      stop = true;
    };
  }, [clock, online]);

  useEffect(() => {
    if (!duty || !token) {
      publishRideOffer(null);
      void stopDutyBackground();
      return undefined;
    }
    const signal: PingSignal = { aborted: false };
    const stopWatch = subscribeDutyOffline(() => {
      if (signal.aborted) return;
      setDuty(false);
      setSince(null);
      void clock.clear().catch(() => undefined);
    });
    void (async () => {
      const background = await startDutyBackground(token);
      if (signal.aborted || background) return;
      void runLocationPings({
        signal,
        read: readRiderFix,
        post: (body) => fixes.post(token, body),
        sleep: (seconds) => interruptibleSleep(seconds, signal),
        onOffline: () => {
          if (signal.aborted) return;
          setDuty(false);
          setSince(null);
          void clock.clear().catch(() => undefined);
        },
      });
      void runRideOfferPoll({
        signal,
        poll: () => offers.poll(token),
        sleep: (seconds) => interruptibleSleep(seconds, signal),
        onOffer: (offer) => {
          if (!signal.aborted) publishRideOffer(offer);
        },
      });
    })();
    return () => {
      signal.aborted = true;
      stopWatch();
      void stopDutyBackground();
    };
  }, [clock, duty, fixes, offers, token]);

  useEffect(() => {
    let stop = false;
    void (async () => {
      const pin = await readCurrentPin();
      if (stop) return;
      if (!pin) {
        setAddress(locationUnavailable);
        return;
      }
      setCenter(pin);
      const line = await readPlaceLine(pin);
      if (stop) return;
      setAddress(line ?? locationUnavailable);
    })();
    return () => {
      stop = true;
    };
  }, []);

  async function changeDuty(): Promise<void> {
    if (duty && ride) {
      setDutyError(null);
      Alert.alert(rideInProgressAlert);
      return;
    }
    setSaving(true);
    setDutyError(null);
    const next = !duty;
    try {
      const saved = await api.setOnline(token, next);
      await ready.current;
      if (!active.current) return;
      await rememberDuty(saved, clock, setDuty, setSince);
    } catch (caught) {
      if (!active.current) return;
      const detail = errorDetail(caught);
      if (detail === rideInProgressAlert) Alert.alert(rideInProgressAlert);
      else setDutyError(detail);
    } finally {
      if (active.current) setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor={brand.forest} translucent />
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <Gradient
          token="brand"
          style={[styles.header, { paddingTop: insets.top + headerContentInset }]}
        >
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Text color={semantic.textOnGold} style={styles.initials}>
                {riderInitials(name)}
              </Text>
            </View>
            <View style={styles.identityCopy}>
              <Text
                color={semantic.textOnBrand}
                accessibilityRole="header"
                numberOfLines={1}
                style={styles.greeting}
              >
                {homeGreeting(name)}
              </Text>
              <View style={styles.zone}>
                <Icon name="pin" size={12} color={mint[300]} />
                <Text color={mint[200]} numberOfLines={1} style={styles.zoneLabel}>
                  {address}
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={notificationsLabel}
                onPress={() => undefined}
                onPressIn={() => setHeld('bell')}
                onPressOut={() => setHeld(null)}
              >
                <View style={pressedFace(styles.bell, held === 'bell')}>
                  <Icon name="bell" size={20} color={semantic.textOnBrand} />
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={sosLabel}
                onPress={() => {
                  void dialEmergency(emergencyPhone, openUrl);
                }}
                onPressIn={() => setHeld('sos')}
                onPressOut={() => setHeld(null)}
              >
                <View style={pressedFace(styles.sos, held === 'sos')}>
                  <Icon name="alert" size={16} color={semantic.textOnBrand} />
                  <Text color={semantic.textOnBrand} style={styles.sosLabel}>
                    {sosLabel}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>
          <View style={styles.duty}>
            <View style={styles.dutyStatus}>
              <DutyMark online={duty} />
              <View style={styles.dutyCopy}>
                <Text color={semantic.textOnBrand} numberOfLines={1} style={styles.statusCopy}>
                  {duty ? onlineTitle : offlineTitle}
                </Text>
                <Text color={mint[200]} numberOfLines={1} style={styles.statusMeta}>
                  {dutyMeta}
                </Text>
              </View>
            </View>
            <View style={styles.dutySlot}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={duty ? goOfflineLabel : goOnlineLabel}
                accessibilityState={{ disabled: saving }}
                disabled={saving}
                onPress={() => {
                  void changeDuty();
                }}
                onPressIn={() => setHeld('duty')}
                onPressOut={() => setHeld(null)}
              >
                <View style={dutyFace(duty, held === 'duty')}>
                  <PowerMark
                    color={duty ? semantic.textOnBrand : semantic.textOnGold}
                    size={duty ? 18 : 20}
                  />
                  <Text
                    color={duty ? semantic.textOnBrand : semantic.textOnGold}
                    style={duty ? styles.dutyButtonLabel : styles.dutyButtonLabelGold}
                  >
                    {duty ? goOfflineLabel : goOnlineLabel}
                  </Text>
                </View>
              </Pressable>
            </View>
            {dutyError ? (
              <Text variant="footnote" color={semantic.danger}>
                {dutyError}
              </Text>
            ) : null}
          </View>
        </Gradient>
        {ride || duty ? (
          <View style={styles.body}>
            {ride ? (
              <ActiveOrderCard
                ride={ride}
                onPress={(orderId) => {
                  onOpenOrder?.(orderId);
                }}
              />
            ) : null}
            {duty && !ride ? (
              <View style={styles.card}>
                <View style={styles.searchTitle}>
                  <View style={styles.searchDot} />
                  <Text style={styles.searchTitleCopy}>{searchingTitle}</Text>
                </View>
                <OrderSearchMap center={center} />
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      <View pointerEvents="none" style={[styles.statusFill, { height: insets.top }]} />
    </View>
  );
}

async function rememberDuty(
  saved: Presence,
  clock: DutySinceStore,
  setDuty: (online: boolean) => void,
  setSince: (since: number | null) => void,
): Promise<void> {
  const started = saved.online ? (saved.onlineSince ?? Date.now()) : null;
  setDuty(saved.online);
  setSince(started);
  try {
    if (started == null) await clock.clear();
    else await clock.write(started);
  } catch {
    // The server already stored the duty flag. The header still shows it.
  }
}
