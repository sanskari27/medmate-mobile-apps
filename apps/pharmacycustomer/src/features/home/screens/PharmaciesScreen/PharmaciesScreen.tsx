import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Text } from '@medmate/base-components';
import { brand, fontFamily, fontWeight, gold, semantic, spacing } from '@medmate/theme';

import { useAppSelector } from '../../../../hooks/use-store';
import { selectHomePharmacies } from '../../../../store/selectors/home.selectors';
import { pharmacyTitle, type NearbyPharmacy } from '../../types/home';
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
  closedLabel,
  closesSoonLabel,
} from '../../utils/copy';
import {
  fastestOpenMinutes,
  matchesFilters,
  matchesQuery,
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
  const pharmacies = useAppSelector(selectHomePharmacies);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<PharmacyFilters>(openFilters);
  const online = onlinePharmacies(pharmacies);
  const searched = online.filter((pharmacy) => matchesQuery(pharmacy, query));
  const visible = searched.filter((pharmacy) => matchesFilters(pharmacy, filters));
  const openCount = openStoreCount(online);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Text variant="sectionTitle" accessibilityRole="header">
          {pharmaciesLead}{' '}
          <Text variant="sectionTitle" color={semantic.action}>
            {pharmaciesAccent}
          </Text>
        </Text>
        <Text variant="caption1" color={semantic.textMuted}>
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
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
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
              <PharmacyCard key={pharmacy.pharmacyId} pharmacy={pharmacy} clock={clock} />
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

function PharmacyCard({ pharmacy, clock }: { pharmacy: NearbyPharmacy; clock: Date }) {
  const title = pharmacyTitle(pharmacy.name?.trim() || null, pharmacyFallback);
  const place = pharmacy.address || pharmacy.city || '';
  const licence = licenceLine(pharmacy.licenceNumber, pharmacy.pharmacistName);
  const hours = placeHours(place, pharmacy.closed, pharmacy.closesOn);
  const tag = storeHoursTag(pharmacy.closed, pharmacy.closesOn, clock);

  return (
    <View accessibilityLabel={title} style={styles.card}>
      <View style={styles.badges}>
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
      </View>
      <View style={styles.nameRow}>
        <Text variant="headline" numberOfLines={1} style={styles.name}>
          {title}
        </Text>
        <Icon name="shield" size={16} color={semantic.action} />
      </View>
      <Text variant="caption1" color={pharmacy.closed ? semantic.textMuted : brand.green700}>
        {hours}
      </Text>
      {licence === null ? null : (
        <Text variant="caption1" color={semantic.textMuted}>
          {licence}
        </Text>
      )}
      <View style={styles.divider} />
      <View style={styles.fee}>
        <Icon name="tag" size={14} color={gold.ink} />
        <Text variant="caption1" color={gold.ink}>
          {deliveryFeeLabel(pharmacy.deliveryCharge.amount)}
        </Text>
      </View>
    </View>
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
