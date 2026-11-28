import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable } from 'react-native';

import { idleCareApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { CareApi } from '../../../care/api/care.api';
import type { CatalogHit } from '../../../care/types/care';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import {
  searchBack,
  searchFailed,
  searchFieldLabel,
  searchLoading,
  searchNone,
  searchPrompt,
} from '../../utils/copy';
import { initialQuery, SearchScreen, searchPhase } from './SearchScreen';

const Stack = createNativeStackNavigator();

function Origin() {
  const navigation = useNavigation<NativeStackNavigationProp<DashboardStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="open search"
      onPress={() => navigation.navigate('Search', { query: 'Telma' })}
    />
  );
}

function renderSearch(careApi: CareApi) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={Origin} />
        <Stack.Screen name="Search" component={SearchScreen} />
      </Stack.Navigator>
    </NavigationContainer>,
    { careApi, preloadedState: signedInState() },
  );
}

describe('SearchScreen', () => {
  it('reads the opening query and names each result phase', () => {
    expect(initialQuery(undefined)).toBe('');
    expect(initialQuery({})).toBe('');
    expect(initialQuery({ query: undefined })).toBe('');
    expect(initialQuery({ query: '' })).toBe('');
    expect(initialQuery({ query: 'Telma' })).toBe('Telma');
    expect(searchPhase('T', 'ready', 1)).toBe('prompt');
    expect(searchPhase('Te', 'idle', 0)).toBe('loading');
    expect(searchPhase('Te', 'loading', 0)).toBe('loading');
    expect(searchPhase('Te', 'failed', 2)).toBe('failed');
    expect(searchPhase('Te', 'ready', 0)).toBe('empty');
    expect(searchPhase('Te', 'ready', 1)).toBe('ready');
  });

  it('fills the field from the previous screen and looks up the catalogue', async () => {
    const pending: {
      resolve: (hits: CatalogHit[]) => void;
      reject: (error: Error) => void;
    }[] = [];
    const careApi = idleCareApi({
      search: jest.fn(
        () =>
          new Promise<CatalogHit[]>((resolve, reject) => {
            pending.push({ resolve, reject });
          }),
      ),
    });
    const view = renderSearch(careApi);
    fireEvent.press(view.getByLabelText('open search'));
    expect(view.getByLabelText(searchFieldLabel)).toHaveProp('value', 'Telma');
    expect(view.getByLabelText(searchLoading)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'Calcium');
    pending[0]?.resolve([{ productId: 'CARE1', name: 'Telma' }]);
    pending[1]?.resolve([{ productId: 'CARE2', name: 'Calcium' }]);
    expect(await view.findByText('Calcium')).toBeTruthy();
    expect(view.queryByText('Telma')).toBeNull();

    fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'C');
    expect(await view.findByText(searchPrompt)).toBeTruthy();
    expect(view.queryByText('Calcium')).toBeNull();

    fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'Zz');
    pending[2]?.resolve([]);
    expect(await view.findByText(searchNone)).toBeTruthy();

    fireEvent.changeText(view.getByLabelText(searchFieldLabel), 'Err');
    pending[3]?.reject(new Error('down'));
    expect(await view.findByText(searchFailed)).toBeTruthy();

    fireEvent.press(view.getByLabelText(searchBack));
    expect(view.getByLabelText('open search')).toBeTruthy();
  });
});
