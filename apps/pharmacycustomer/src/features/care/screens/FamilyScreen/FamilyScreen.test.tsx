import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Pressable, Text } from 'react-native';

import { bottomPadding, mockBottomInset } from '../../../../../test/insets';
import { idleCareApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { FamilyMember } from '../../types/care';
import { addFamilyMember, careFailed, familyScreenTitle, tryAgain } from '../../utils/copy';
import { FamilyScreen } from './FamilyScreen';

const Stack = createNativeStackNavigator();

function person(overrides: Partial<FamilyMember>): FamilyMember {
  return {
    id: 'self',
    displayName: 'Priya Sharma',
    relation: 'self',
    ageYears: 34,
    birthday: null,
    conditions: [],
    allergies: [],
    mobile: null,
    consent: true,
    medicineCount: 3,
    dosesTakenToday: 3,
    dosesToday: 5,
    ...overrides,
  };
}

function Marker() {
  const navigation = useNavigation();
  return (
    <>
      <Text>opened</Text>
      <Pressable accessibilityLabel="leave stub" onPress={() => navigation.goBack()} />
    </>
  );
}

function renderFamily(family = idleCareApi().family) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Family" component={FamilyScreen} />
        <Stack.Screen name="Dosage" component={Marker} />
        <Stack.Screen name="FamilyMember" component={Marker} />
      </Stack.Navigator>
    </NavigationContainer>,
    {
      careApi: idleCareApi({ family }),
      preloadedState: signedInState(),
    },
  );
}

describe('FamilyScreen', () => {
  it('opens a schedule and an edit form from the family list', async () => {
    const view = renderFamily(
      jest.fn(async () => ({
        today: '2026-11-30',
        members: [
          person({}),
          person({
            id: 'amma',
            displayName: 'Amma',
            relation: 'mother',
            ageYears: 62,
            conditions: ['diabetes'],
            allergies: ['penicillin'],
            medicineCount: 1,
          }),
          person({
            id: 'appa',
            displayName: 'Appa',
            relation: 'father',
            ageYears: null,
            medicineCount: 0,
          }),
        ],
      })),
    );
    expect(await view.findByText(familyScreenTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    expect(view.getByText('You')).toBeTruthy();
    expect(view.getByText('Diabetes')).toBeTruthy();
    expect(view.getByText('Allergy: Penicillin')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Schedule Priya Sharma'));
    expect(view.getByText('opened')).toBeTruthy();
    fireEvent.press(view.getByLabelText('leave stub'));
    expect(await view.findByText('Amma')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Schedule Amma'));
    expect(view.getByText('opened')).toBeTruthy();
    fireEvent.press(view.getByLabelText('leave stub'));
    expect(await view.findByText('Amma')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Edit Amma'));
    expect(view.getByText('opened')).toBeTruthy();
    fireEvent.press(view.getByLabelText('leave stub'));
    expect(await view.findByText('Appa')).toBeTruthy();
    expect(await view.findByLabelText(addFamilyMember)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addFamilyMember));
    expect(view.getByText('opened')).toBeTruthy();
  });

  it('tries the family list again after it fails', async () => {
    let fail = true;
    const view = renderFamily(
      jest.fn(async () => {
        if (fail) throw new Error('down');
        return { today: '2026-11-30', members: [person({})] };
      }),
    );
    expect(await view.findByText(careFailed)).toBeTruthy();
    fail = false;
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText('Priya Sharma')).toBeTruthy();
  });

  it('keeps the add action when the list is empty', async () => {
    const view = renderFamily(jest.fn(async () => ({ today: '2026-11-30', members: [] })));
    expect(await view.findByLabelText(addFamilyMember)).toBeTruthy();
  });

  it('keeps the add button above the system bar', async () => {
    mockBottomInset(48);
    const view = renderFamily(
      jest.fn(async () => ({ today: '2026-11-30', members: [person({})] })),
    );
    expect(bottomPadding(await view.findByLabelText(addFamilyMember))).toBe(48);
    jest.restoreAllMocks();
  });
});
