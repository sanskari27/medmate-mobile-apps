import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  Button,
  Gradient,
  Icon,
  type IconName,
  Pressable,
  Spinner,
  Text,
  useTheme,
} from '@medmate/base-components';
import { brand, fontFamily, fontWeight, mint } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { Chip } from '../../../../shared/components/Chip/Chip';
import { ScreenHeader } from '../../../../shared/components/ScreenHeader/ScreenHeader';
import { pharmacyInitials, pharmacyTitle, type NearbyPharmacy } from '../../types/home';
import {
  allHoursTag,
  allHoursTitle,
  arrivalLabel,
  closedLabel,
  closesSoonLabel,
  deliveringCount,
  deliveryFeeLabel,
  distanceLabel,
  hoursLabel,
  howDeliveryFee,
  howDeliveryPartner,
  howDeliveryTime,
  howDeliveryTitle,
  licenceLine,
  namedPlace,
  nearestToYou,
  noDeliveryFee,
  openAllNight,
  openNowLabel,
  openStoreLabel,
  pharmaciesAccent,
  pharmaciesEmpty,
  pharmaciesEmptyNote,
  pharmaciesLead,
  pharmaciesLoading,
  pharmaciesNone,
  pharmaciesNoneNote,
  pharmacyFallback,
  pharmacySearchLabel,
  storesDelivering,
  tryAgain,
  under20Label,
  visitStore,
  within1Label,
} from '../../utils/copy';
import {
  fastestOpenMinutes,
  matchesFilters,
  matchesQuery,
  nearestAllHoursPharmacy,
  nearestFreePharmacy,
  nearbyHoursKnown,
  onlinePharmacies,
  openFilters,
  openStoreCount,
  storeHoursTag,
} from '../../utils/pharmacies';
import { usePharmaciesScreenStyles } from './PharmaciesScreen.styles';
import {
  selectHomePharmacies,
  selectHomeStatus,
  selectHomeError,
  selectSelectedAddress,
} from '../../../../store/selectors';
import { failureCopy, homeBody } from '../HomeScreen/HomeScreen';
import { loadHome } from '../../store/home.slice';

export function PharmaciesScreen({ clock = new Date() }: { clock?: Date }) {
  const styles = usePharmaciesScreenStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const dispatch = useAppDispatch();
  const pharmacies = useAppSelector(selectHomePharmacies);
  const status = useAppSelector(selectHomeStatus);
  const error = useAppSelector(selectHomeError);
  const phase = homeBody(useAppSelector(selectSelectedAddress) !== null, status);
  const [query, setQuery] = useState('');
  const online = onlinePharmacies(pharmacies);
  const [picked, setFilters] = useState(openFilters);
  const openCount = openStoreCount(online);
  // The tab stays open, so the last store can close while "open now" is picked.
  const filters = { ...picked, openNow: picked.openNow && openCount > 0 };
  const searched = online.filter((pharmacy) => matchesQuery(pharmacy, query));
  const visible = searched.filter((pharmacy) => matchesFilters(pharmacy, filters));

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        backLabel=""
        title={
          <Text variant="sectionTitle" color={semantic.textOnBrand} accessibilityRole="header">
            {`${pharmaciesLead} `}
            <Text variant="sectionTitle" color={brand.gold}>
              {pharmaciesAccent}
            </Text>
          </Text>
        }
      >
        <View style={styles.headerBody}>
          <Text variant="bodySmallMedium" color={mint[100]}>
            {storesDelivering(openCount, fastestOpenMinutes(online))}
          </Text>
          <View style={styles.search}>
            <Icon name="search" size={20} color={semantic.text} />
            <TextInput
              accessibilityLabel={pharmacySearchLabel}
              placeholder={pharmacySearchLabel}
              placeholderTextColor={semantic.textMuted}
              value={query}
              onChangeText={setQuery}
              style={[styles.searchInput, { fontFamily: fontFamily[fontWeight.regular] }]}
            />
          </View>
        </View>
      </ScreenHeader>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <HighlightRail
          pharmacies={online}
          onOpen={(pharmacyId) => navigation.navigate('Pharmacy', { pharmacyId })}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          <Chip
            label={openNowLabel(openCount)}
            selected={filters.openNow}
            onPress={() => setFilters((current) => ({ ...current, openNow: !current.openNow }))}
          />
          <Chip
            label={under20Label}
            selected={filters.under20}
            onPress={() => setFilters((current) => ({ ...current, under20: !current.under20 }))}
          />
          <Chip
            label={within1Label}
            selected={filters.within1Km}
            onPress={() => setFilters((current) => ({ ...current, within1Km: !current.within1Km }))}
          />
          <Chip
            label={noDeliveryFee}
            selected={filters.freeDelivery}
            onPress={() =>
              setFilters((current) => ({ ...current, freeDelivery: !current.freeDelivery }))
            }
          />
        </ScrollView>
        <View style={styles.body}>
          {phase === 'loading' ? <Spinner label={pharmaciesLoading} /> : null}
          {phase === 'failed' ? (
            <>
              <Text variant="body">{failureCopy(error)}</Text>
              <Button label={tryAgain} tone="outline" onPress={() => void dispatch(loadHome())} />
            </>
          ) : null}
          {phase === 'loading' || phase === 'failed' ? null : (
            <>
              <Text variant="sectionEyebrow" color={semantic.textMuted}>
                {deliveringCount(visible.length)}
              </Text>
              {visible.length === 0 ? (
                <EmptyStores filtered={online.length > 0} />
              ) : (
                visible.map((pharmacy) => (
                  <PharmacyCard
                    key={pharmacy.pharmacyId}
                    pharmacy={pharmacy}
                    clock={clock}
                    onOpen={() =>
                      navigation.navigate('Pharmacy', { pharmacyId: pharmacy.pharmacyId })
                    }
                  />
                ))
              )}
            </>
          )}
          <View style={styles.note}>
            <View style={styles.inline}>
              <Icon name="info" size={16} color={semantic.textAccent} />
              <Text variant="cardName">{howDeliveryTitle}</Text>
            </View>
            {[howDeliveryTime, howDeliveryFee, howDeliveryPartner].map((line) => (
              <Text key={line} variant="caption1" color={semantic.textSecondary}>
                {line}
              </Text>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function HighlightRail({
  pharmacies,
  onOpen,
}: {
  pharmacies: NearbyPharmacy[];
  onOpen: (pharmacyId: string) => void;
}) {
  const styles = usePharmaciesScreenStyles();
  const free = nearestFreePharmacy(pharmacies);
  const allHours = nearestAllHoursPharmacy(pharmacies);
  if (free === null && allHours === null) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.highlights}
    >
      {free === null ? null : (
        <Highlight
          pharmacy={free}
          eyebrow={nearestToYou}
          headline={noDeliveryFee}
          onBrand
          onOpen={onOpen}
        />
      )}
      {allHours === null ? null : (
        <Highlight
          pharmacy={allHours}
          eyebrow={openAllNight}
          headline={allHoursTitle}
          onOpen={onOpen}
        />
      )}
    </ScrollView>
  );
}

function Highlight({
  pharmacy,
  eyebrow,
  headline,
  onBrand = false,
  onOpen,
}: {
  pharmacy: NearbyPharmacy;
  eyebrow: string;
  headline: string;
  onBrand?: boolean;
  onOpen: (pharmacyId: string) => void;
}) {
  const styles = usePharmaciesScreenStyles();
  const { gold, semantic } = useTheme();
  const title = storeTitle(pharmacy);
  const ink = onBrand ? semantic.textOnBrand : semantic.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={openStoreLabel(eyebrow, title)}
      onPress={() => onOpen(pharmacy.pharmacyId)}
      style={[styles.highlight, onBrand ? styles.highlightForest : styles.highlightGold]}
    >
      <View style={styles.highlightCopy}>
        <Text variant="sectionEyebrow" color={onBrand ? brand.gold : gold.ink}>
          {eyebrow}
        </Text>
        <Text variant="sectionTitle" color={ink}>
          {headline}
        </Text>
        <Text
          variant="caption1"
          color={onBrand ? mint[100] : semantic.textSecondary}
          numberOfLines={2}
        >
          {namedPlace(title, pharmacy.address || pharmacy.city || '')}
        </Text>
        <View style={styles.inline}>
          <Text variant="controlSmall" color={ink}>
            {visitStore}
          </Text>
          <Icon name="chev-r" size={14} color={ink} />
        </View>
      </View>
      <View style={styles.highlightArt}>
        <StoreArt image={pharmacy.image?.url ?? null} title={title} />
      </View>
    </Pressable>
  );
}

function storeTitle(pharmacy: NearbyPharmacy): string {
  return pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
}

/** The store's photo, or its initials on mint when it has none. */
function StoreArt({ image, title }: { image: string | null; title: string }) {
  const styles = usePharmaciesScreenStyles();
  if (image !== null) {
    return (
      <Image accessible={false} resizeMode="cover" source={{ uri: image }} style={styles.fill} />
    );
  }
  return (
    <Gradient token="art" style={styles.fill}>
      <View style={styles.monogram}>
        <Text variant="sectionTitle" color={brand.gold}>
          {pharmacyInitials(title)}
        </Text>
      </View>
    </Gradient>
  );
}

function EmptyStores({ filtered }: { filtered: boolean }) {
  const styles = usePharmaciesScreenStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={styles.emptyMark}>
        <Icon name={filtered ? 'search' : 'store'} size={28} color={semantic.textAccent} />
      </View>
      <Text variant="headline" style={styles.centred}>
        {filtered ? pharmaciesNone : pharmaciesEmpty}
      </Text>
      <Text variant="bodyMedium" color={semantic.textMuted} style={styles.centred}>
        {filtered ? pharmaciesNoneNote : pharmaciesEmptyNote}
      </Text>
    </View>
  );
}

function PharmacyCard({
  pharmacy,
  clock,
  onOpen,
}: {
  pharmacy: NearbyPharmacy;
  clock: Date;
  onOpen: () => void;
}) {
  const styles = usePharmaciesScreenStyles();
  const { gold, semantic } = useTheme();
  const title = storeTitle(pharmacy);
  const place = pharmacy.address || pharmacy.city || '';
  const licence = licenceLine(pharmacy.licenceNumber, pharmacy.pharmacistName);
  const hours = nearbyHoursKnown(pharmacy)
    ? hoursLabel(pharmacy.closed, pharmacy.closesOn, pharmacy.opensAt, clock)
    : null;
  const closesSoon = storeHoursTag(pharmacy.closed, pharmacy.closesOn, clock) === 'soon';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onOpen}
      style={styles.card}
    >
      <View style={styles.cover}>
        <View style={[styles.fill, pharmacy.closed ? styles.coverClosed : null]}>
          <StoreArt image={(pharmacy.banner ?? pharmacy.image)?.url ?? null} title={title} />
        </View>
        {pharmacy.closed ? (
          <View style={[styles.time, styles.timeClosed]}>
            <Icon name="clock" size={14} color={semantic.textSecondary} />
            <Text variant="controlSmall" color={semantic.textSecondary}>
              {closedLabel}
            </Text>
          </View>
        ) : (
          <View style={styles.time}>
            <Icon name="zap" size={14} color={brand.forest} />
            <Text variant="controlSmall" color={brand.forest}>
              {arrivalLabel(pharmacy.distanceKm)}
            </Text>
          </View>
        )}
        <View style={styles.distance}>
          <Text variant="labelMedium">{distanceLabel(pharmacy.distanceKm)}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.inline}>
          <Text variant="headline" numberOfLines={1} style={styles.name}>
            {title}
          </Text>
          <Icon name="shield" size={16} color={semantic.textAccent} />
        </View>
        {place.length === 0 && hours === null ? null : (
          <Text variant="caption1" color={semantic.textMuted}>
            {place.length > 0 && hours !== null ? `${place} · ` : place}
            {hours === null ? null : (
              <Text
                variant="caption1"
                color={pharmacy.closed ? semantic.textMuted : semantic.textAccentStrong}
              >
                {hours}
              </Text>
            )}
          </Text>
        )}
        {licence === null ? null : (
          <Text variant="caption1" color={semantic.textMuted}>
            {licence}
          </Text>
        )}
        {pharmacy.deliveryCharge === null && !closesSoon && !pharmacy.openAllHours ? null : (
          <View style={styles.perks}>
            {pharmacy.deliveryCharge === null ? null : (
              <Perk icon="scooter" label={deliveryFeeLabel(pharmacy.deliveryCharge.amount)} />
            )}
            {pharmacy.openAllHours ? <Perk icon="clock" label={allHoursTag} /> : null}
            {closesSoon ? <Perk icon="clock" label={closesSoonLabel} color={gold.ink} /> : null}
          </View>
        )}
      </View>
    </Pressable>
  );
}

function Perk({ icon, label, color }: { icon: IconName; label: string; color?: string }) {
  const styles = usePharmaciesScreenStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.inline}>
      <Icon name={icon} size={16} color={color ?? semantic.textAccent} />
      <Text variant="bodySmallMedium" color={color ?? semantic.textSecondary}>
        {label}
      </Text>
    </View>
  );
}
