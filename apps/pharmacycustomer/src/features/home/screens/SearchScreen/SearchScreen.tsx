import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gradient, Icon, Spinner, Text } from '@medmate/base-components';
import { fontFamily, fontWeight, semantic, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch } from '../../../../hooks/use-store';
import { searchMedicines } from '../../../care/store/care.slice';
import type { CatalogHit } from '../../../care/types/care';
import {
  searchBack,
  searchFailed,
  searchFieldLabel,
  searchLoading,
  searchNone,
  searchPrompt,
  searchScreenTitle,
} from '../../utils/copy';
import { searchScreenStyles as styles } from './SearchScreen.styles';

type SearchParams = DashboardStackParamList['Search'];
type SearchStatus = 'idle' | 'loading' | 'ready' | 'failed';

export function initialQuery(params: SearchParams): string {
  if (params === undefined || params.query === undefined) return '';
  return params.query;
}

export function searchPhase(
  query: string,
  status: SearchStatus,
  count: number,
): 'prompt' | 'loading' | 'failed' | 'empty' | 'ready' {
  if (query.trim().length < 2) return 'prompt';
  if (status === 'idle' || status === 'loading') return 'loading';
  if (status === 'failed') return 'failed';
  if (count === 0) return 'empty';
  return 'ready';
}

export function SearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Search'>>();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState(initialQuery(route.params));
  const [hits, setHits] = useState<CatalogHit[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const phase = searchPhase(query, status, hits.length);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setHits([]);
      setStatus('idle');
      return;
    }
    let active = true;
    setStatus('loading');
    void dispatch(searchMedicines(trimmed)).then((result) => {
      if (!active) return;
      if (searchMedicines.fulfilled.match(result)) {
        setHits(result.payload);
        setStatus('ready');
      } else {
        setHits([]);
        setStatus('failed');
      }
    });
    return () => {
      active = false;
    };
  }, [dispatch, query]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Gradient token="brand" style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.bar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searchBack}
            onPress={() => navigation.goBack()}
            style={styles.back}
          >
            <Icon name="arrow-left" size={24} color={semantic.textOnBrand} />
          </Pressable>
          <Text variant="sectionTitle" color={semantic.textOnBrand}>
            {searchScreenTitle}
          </Text>
        </View>
        <View style={styles.search}>
          <Icon name="search" size={20} color={semantic.textMuted} />
          <TextInput
            accessibilityLabel={searchFieldLabel}
            placeholder={searchFieldLabel}
            placeholderTextColor={semantic.textMuted}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoFocus
            style={[styles.searchInput, { fontFamily: fontFamily[fontWeight.regular] }]}
          />
        </View>
      </Gradient>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {phase === 'prompt' ? <Text variant="body">{searchPrompt}</Text> : null}
        {phase === 'loading' ? <Spinner label={searchLoading} /> : null}
        {phase === 'failed' ? <Text variant="body">{searchFailed}</Text> : null}
        {phase === 'empty' ? <Text variant="body">{searchNone}</Text> : null}
        {phase === 'ready'
          ? hits.map((hit) => (
              <View key={hit.productId} style={styles.result}>
                <Text variant="filterLabel">{hit.name}</Text>
              </View>
            ))
          : null}
      </ScrollView>
    </View>
  );
}
