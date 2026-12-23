import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gradient, Icon, Text } from '@medmate/base-components';
import { brand, fontFamily, fontWeight, gold, mint, semantic, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppSelector } from '../../../../hooks/use-store';
import { selectHomePharmacies } from '../../../../store/selectors/home.selectors';
import { pharmacyInitials, pharmacyTitle, type NearbyPharmacy } from '../../types/home';
import {
  arrivalLabel,
  deliveringCount,
  deliveryFeeLabel,
  distanceLabel,
  howDeliveryFee,
  howDeliveryPartner,
  howDeliveryTime,
  howDeliveryTitle,
  licenceLine,
  noDeliveryFee,
  openNowLabel,
  pharmaciesAccent,
  pharmaciesEmpty,
  pharmaciesEmptyNote,
  pharmaciesLead,
  pharmaciesNone,
  pharmaciesNoneNote,
  pharmacyFallback,
  pharmacySearchLabel,
  placeHours,
  storesDelivering,
  under20Label,
  within1Label,
  allHoursTag,
  allHoursTitle,
  visitStore,
  closedLabel,
  closesSoonLabel,
  namedPlace,
  nearestToYou,
  openAllNight,
  openStoreLabel,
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
  type PharmacyFilters,
  type StoreHoursTag,
} from '../../utils/pharmacies';
import { pharmaciesScreenStyles as styles } from './PharmaciesScreen.styles';

export function PharmaciesScreen({ clock = new Date() }: { clock?: Date }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const pharmacies = useAppSelector(selectHomePharmacies);
  const [query, setQuery] = useState('');
  const online = onlinePharmacies(pharmacies);
  const [filters, setFilters] = useState<PharmacyFilters>({
    ...openFilters,
    openNow: openStoreCount(online) > 0,
  });
  const searched = online.filter((pharmacy) => matchesQuery(pharmacy, query));
  const visible = searched.filter((pharmacy) => matchesFilters(pharmacy, filters));
  const openCount = openStoreCount(online);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Gradient token="brand" style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Text variant="headlineMedium" accessibilityRole="header">
          <Text variant="headlineMedium" color={semantic.textOnBrand}>
            {`${pharmaciesLead} `}
          </Text>
          <Text variant="headlineMedium" color={brand.gold}>
            {pharmaciesAccent}
          </Text>
        </Text>
        <Text variant="caption1" color={mint[200]}>
          {storesDelivering(openCount, fastestOpenMinutes(online))}
        </Text>
        <View style={styles.search}>
          <Icon name="search" size={24} color={semantic.textMuted} />
          <TextInput
            accessibilityLabel={pharmacySearchLabel}
            placeholder={pharmacySearchLabel}
            placeholderTextColor={semantic.textMuted}
            value={query}
            onChangeText={setQuery}
            style={[styles.searchInput, { fontFamily: fontFamily[fontWeight.regular] }]}
          />
        </View>
      </Gradient>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          <HighlightRail
            pharmacies={online}
            onOpen={(pharmacyId) => navigation.navigate('Pharmacy', { pharmacyId })}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            <FilterChip
              label={openNowLabel(openCount)}
              selected={filters.openNow}
              onPress={() => setFilters((current) => ({ ...current, openNow: !current.openNow }))}
            />
            <FilterChip
              label={under20Label}
              selected={filters.under20}
              onPress={() => setFilters((current) => ({ ...current, under20: !current.under20 }))}
            />
            <FilterChip
              label={within1Label}
              selected={filters.within1Km}
              onPress={() =>
                setFilters((current) => ({ ...current, within1Km: !current.within1Km }))
              }
            />
            <FilterChip
              label={noDeliveryFee}
              selected={filters.freeDelivery}
              onPress={() =>
                setFilters((current) => ({ ...current, freeDelivery: !current.freeDelivery }))
              }
            />
          </ScrollView>
          <Text variant="sectionEyebrow" color={brand.green700}>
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
                onOpen={() => navigation.navigate('Pharmacy', { pharmacyId: pharmacy.pharmacyId })}
              />
            ))
          )}
          <View style={styles.note}>
            <View style={styles.noteTitle}>
              <Icon name="info" size={16} color={semantic.text} />
              <Text variant="subheadlineEmphasized">{howDeliveryTitle}</Text>
            </View>
            <Text variant="caption1" color={semantic.textSecondary}>
              {howDeliveryTime}
            </Text>
            <Text variant="caption1" color={semantic.textSecondary}>
              {howDeliveryFee}
            </Text>
            <Text variant="caption1" color={semantic.textSecondary}>
              {howDeliveryPartner}
            </Text>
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
  const free = nearestFreePharmacy(pharmacies);
  const allHours = nearestAllHoursPharmacy(pharmacies);
  if (free === null && allHours === null) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.highlights}
    >
      {free === null ? null : <FreeHighlight pharmacy={free} onOpen={onOpen} />}
      {allHours === null ? null : <AllHoursHighlight pharmacy={allHours} onOpen={onOpen} />}
    </ScrollView>
  );
}

function FreeHighlight({
  pharmacy,
  onOpen,
}: {
  pharmacy: NearbyPharmacy;
  onOpen: (pharmacyId: string) => void;
}) {
  const title = pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={openStoreLabel(nearestToYou, title)}
      onPress={() => onOpen(pharmacy.pharmacyId)}
      style={[styles.highlight, styles.highlightFree]}
    >
      <View style={styles.highlightCopy}>
        <Text variant="sectionEyebrow" color={brand.gold}>
          {nearestToYou}
        </Text>
        <Text variant="titleLarge" color={semantic.textOnBrand}>
          {noDeliveryFee}
        </Text>
        <Text variant="caption1" color={mint[200]} numberOfLines={2}>
          {title}
        </Text>
      </View>
      <PharmacyPhoto pharmacy={pharmacy} />
    </Pressable>
  );
}

function AllHoursHighlight({
  pharmacy,
  onOpen,
}: {
  pharmacy: NearbyPharmacy;
  onOpen: (pharmacyId: string) => void;
}) {
  const title = pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
  const place = pharmacy.address || pharmacy.city || '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={openStoreLabel(openAllNight, title)}
      onPress={() => onOpen(pharmacy.pharmacyId)}
      style={styles.nightCard}
    >
      <View style={styles.highlightCopy}>
        <Text variant="sectionEyebrow" color={gold.ink}>
          {openAllNight}
        </Text>
        <Text variant="titleLarge" color={semantic.text}>
          {allHoursTitle}
        </Text>
        <Text variant="caption1" color={semantic.textSecondary} numberOfLines={2}>
          {namedPlace(title, place)}
        </Text>
        <View style={styles.visit}>
          <Text variant="subheadlineEmphasized" color={brand.green700}>
            {visitStore}
          </Text>
          <Icon name="chev-r" size={14} color={brand.green700} />
        </View>
      </View>
      <PharmacyPhoto pharmacy={pharmacy} />
    </Pressable>
  );
}

function PharmacyPhoto({ pharmacy }: { pharmacy: NearbyPharmacy }) {
  const title = pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
  const cover = pharmacy.image;
  if (cover === null) {
    return (
      <View style={styles.photo}>
        <Text variant="headline" color={brand.forest}>
          {pharmacyInitials(title)}
        </Text>
      </View>
    );
  }
  return <Image accessible={false} source={{ uri: cover.url }} style={styles.photo} />;
}

function EmptyStores({ filtered }: { filtered: boolean }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyMark}>
        <Icon name={filtered ? 'search' : 'store'} size={28} color={brand.forest} />
      </View>
      <Text variant="headline" style={styles.emptyTitle}>
        {filtered ? pharmaciesNone : pharmaciesEmpty}
      </Text>
      <Text variant="body" color={semantic.textMuted} style={styles.emptyNote}>
        {filtered ? pharmaciesNoneNote : pharmaciesEmptyNote}
      </Text>
    </View>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}
    >
      {selected ? <Icon name="check" size={18} color={semantic.textOnBrand} /> : null}
      <Text
        variant="subheadlineEmphasized"
        color={selected ? semantic.textOnBrand : semantic.textSecondary}
      >
        {label}
      </Text>
    </Pressable>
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
  const title = pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
  const place = pharmacy.address || pharmacy.city || '';
  const licence = licenceLine(pharmacy.licenceNumber, pharmacy.pharmacistName);
  const hoursKnown = nearbyHoursKnown(pharmacy);
  const hours = hoursKnown
    ? placeHours(place, pharmacy.closed, pharmacy.closesOn, pharmacy.opensAt, clock)
    : place.length === 0
      ? null
      : place;
  const tag = hoursKnown ? storeHoursTag(pharmacy.closed, pharmacy.closesOn, clock) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onOpen}
      style={styles.card}
    >
      <View style={styles.cover}>
        <CardCover pharmacy={pharmacy} title={title} />
        <View style={styles.coverMeta}>
          <View style={styles.time}>
            <Icon name="bolt" size={12} color={brand.forest} />
            <Text variant="captionStrong" color={brand.forest}>
              {arrivalLabel(pharmacy.distanceKm)}
            </Text>
          </View>
          <View style={styles.distance}>
            <Text variant="tag">{distanceLabel(pharmacy.distanceKm)}</Text>
          </View>
          {tag === null ? null : <HoursTag kind={tag} />}
          {pharmacy.openAllHours ? (
            <View style={styles.allHours}>
              <Text variant="tag" color={brand.forest}>
                {allHoursTag}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.nameRow}>
          <Text variant="headline" numberOfLines={1} style={styles.name}>
            {title}
          </Text>
          <Icon name="shield" size={16} color={semantic.action} />
        </View>
        {hours === null ? null : (
          <Text variant="caption1" color={pharmacy.closed ? semantic.textMuted : brand.green700}>
            {hours}
          </Text>
        )}
        {licence === null ? null : (
          <Text variant="caption1" color={semantic.textMuted}>
            {licence}
          </Text>
        )}
        {pharmacy.deliveryCharge === null ? null : (
          <>
            <View style={styles.divider} />
            <View style={styles.fee}>
              <Icon name="tag" size={14} color={gold.ink} />
              <Text variant="caption1" color={gold.ink}>
                {deliveryFeeLabel(pharmacy.deliveryCharge.amount)}
              </Text>
            </View>
          </>
        )}
      </View>
    </Pressable>
  );
}

function CardCover({ pharmacy, title }: { pharmacy: NearbyPharmacy; title: string }) {
  const cover = pharmacy.banner ?? pharmacy.image;
  if (cover === null) {
    return (
      <Gradient token="art" style={styles.coverFill}>
        <Text variant="headline" color={brand.forest}>
          {pharmacyInitials(title)}
        </Text>
      </Gradient>
    );
  }
  return (
    <Image
      accessible={false}
      resizeMode="cover"
      source={{ uri: cover.url }}
      style={styles.coverFill}
    />
  );
}

function HoursTag({ kind }: { kind: StoreHoursTag }) {
  const soon = kind === 'soon';
  return (
    <View style={[styles.tag, soon ? styles.tagSoon : styles.tagClosed]}>
      <Icon name={soon ? 'clock' : 'x'} size={12} color={soon ? gold.ink : semantic.danger} />
      <Text variant="tag" color={soon ? gold.ink : semantic.danger}>
        {soon ? closesSoonLabel : closedLabel}
      </Text>
    </View>
  );
}
