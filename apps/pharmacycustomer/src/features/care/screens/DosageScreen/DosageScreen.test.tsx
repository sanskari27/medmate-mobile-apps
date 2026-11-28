import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Pressable, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { idleCareApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { CareApi } from '../../api/care.api';
import type { DosageBoard } from '../../types/care';
import {
  addMedicine,
  addPerson,
  careFailed,
  dosageDisclaimer,
  dueNow,
  everyoneLabel,
  familyTitle,
  refillLabel,
  skipName,
  takeLabel,
  tryAgain,
  undoName,
} from '../../utils/copy';
import { dosagePhase, DosageScreen, leaveCare } from './DosageScreen';

const Stack = createNativeStackNavigator();

function Stub() {
  const navigation = useNavigation();
  const route = useRoute();
  return (
    <View>
      <Text>{route.name}</Text>
      <Pressable accessibilityLabel="leave stub" onPress={() => navigation.goBack()} />
    </View>
  );
}

function rich(overrides: Partial<DosageBoard> = {}): DosageBoard {
  return {
    date: '2026-11-30',
    today: '2026-11-30',
    memberId: null,
    people: [
      { id: 'self', name: 'Priya', relation: 'self' },
      { id: 'amma', name: 'Amma', relation: 'mother' },
    ],
    progress: { taken: 3, total: 5, percent: 60, next: 'Calcium · 8:00 pm' },
    week: [
      { date: '2026-11-27', weekday: 'Thu', day: 27, complete: false, today: false, selected: false, percent: 40 },
      { date: '2026-11-28', weekday: 'Fri', day: 28, complete: true, today: false, selected: false, percent: 100 },
      { date: '2026-11-29', weekday: 'Sat', day: 29, complete: false, today: false, selected: false, percent: 0 },
      { date: '2026-11-30', weekday: 'Mon', day: 30, complete: false, today: true, selected: true, percent: 60 },
      { date: '2026-12-01', weekday: 'Tue', day: 1, complete: false, today: false, selected: false, percent: 0 },
    ],
    lowStock: { medicineId: 'telma', productId: 'CARE1', title: 'Telma · 4 left', detail: 'About 4 days of supply' },
    groups: [
      {
        slot: 'morning',
        taken: 1,
        total: 1,
        doses: [
          {
            id: 'taken',
            medicineId: 'telma',
            name: 'Telma',
            detail: '1 tablet · after food',
            time: '08:00',
            timeLabel: '8:00 am',
            status: 'taken',
            due: false,
          },
        ],
      },
      {
        slot: 'evening',
        taken: 0,
        total: 1,
        doses: [
          {
            id: 'due',
            medicineId: 'calcium',
            name: 'Calcium',
            detail: '1 tablet · any time',
            time: '20:00',
            timeLabel: '8:00 pm',
            status: 'pending',
            due: true,
          },
          {
            id: 'later',
            medicineId: 'iron',
            name: 'Iron',
            detail: '1 tablet · any time',
            time: '21:00',
            timeLabel: '9:00 pm',
            status: 'pending',
            due: false,
          },
        ],
      },
    ],
    medicines: [
      {
        id: 'telma',
        name: 'Telma',
        summary: '1 tablet · 8:00 am · Every day',
        stockLine: '4 left',
        productId: 'CARE1',
      },
      {
        id: 'calcium',
        name: 'Calcium daily',
        summary: '1 tablet · 8:00 pm · Every day',
        stockLine: '28 left',
        productId: null,
      },
    ],
    prescriptionId: 'rx',
    ...overrides,
  };
}

function renderDosage(careApi: CareApi, params?: { memberId?: string; date?: string }) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Dosage" component={DosageScreen} initialParams={params} />
        <Stack.Screen name="AddMedicine" component={Stub} />
        <Stack.Screen name="Family" component={Stub} />
        <Stack.Screen name="FamilyMember" component={Stub} />
        <Stack.Screen name="ScheduleFromPrescription" component={Stub} />
      </Stack.Navigator>
    </NavigationContainer>,
    { careApi, preloadedState: signedInState() },
  );
}

describe('DosageScreen', () => {
  it('names the phase from the board request', () => {
    expect(dosagePhase('failed', null)).toBe('failed');
    expect(dosagePhase('ready', rich())).toBe('ready');
    expect(dosagePhase('ready', null)).toBe('loading');
    expect(dosagePhase('idle', null)).toBe('loading');
    const goBack = jest.fn();
    leaveCare({ canGoBack: () => false, goBack });
    expect(goBack).not.toHaveBeenCalled();
    leaveCare({ canGoBack: () => true, goBack });
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it('filters people and days, records a dose, and opens the other care screens', async () => {
    let fail = false;
    const board = rich();
    const careApi = idleCareApi({
      dosage: jest.fn(async (_token: string, memberId: string | null, date: string | null) => {
        if (fail) throw new Error('down');
        return { ...board, memberId, date: date ?? board.today };
      }),
    });
    const view = renderDosage(careApi);
    expect(await view.findByText('Next: Calcium · 8:00 pm')).toBeTruthy();
    expect(view.getByText(dueNow)).toBeTruthy();
    expect(view.getByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));

    fireEvent.press(view.getByLabelText('Amma'));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(everyoneLabel));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Sat'));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(takeLabel('Calcium')));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(skipName('Calcium')));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(undoName('Telma')));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(refillLabel));
    expect(careApi.refill).toHaveBeenCalledWith('access', 'CARE1');
    expect(careApi.markDose).toHaveBeenCalledWith('access', 'due', 'taken');

    fireEvent.press(view.getByLabelText('Telma'));
    expect(view.getByText('AddMedicine')).toBeTruthy();
    fireEvent.press(view.getByLabelText('leave stub'));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addMedicine));
    expect(view.getByText('AddMedicine')).toBeTruthy();
    fireEvent.press(view.getByLabelText('leave stub'));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addPerson));
    expect(view.getByText('FamilyMember')).toBeTruthy();
    fireEvent.press(view.getByLabelText('leave stub'));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText(familyTitle));
    expect(view.getByText('Family')).toBeTruthy();
    fireEvent.press(view.getByLabelText('leave stub'));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();

    fail = true;
    fireEvent.press(view.getByLabelText('Fri'));
    expect(await view.findByText(careFailed)).toBeTruthy();
    fail = false;
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
  });

  it('shows a quiet day and a low-stock line that cannot be refilled', async () => {
    const careApi = idleCareApi({
      dosage: jest.fn(async () =>
        rich({
          progress: { taken: 0, total: 0, percent: 0, next: null },
          lowStock: { medicineId: 'iron', productId: null, title: 'Iron', detail: 'About 28 days' },
          groups: [],
          medicines: [],
          prescriptionId: null,
        }),
      ),
    });
    const view = renderDosage(careApi, { memberId: 'amma', date: '2026-11-29' });
    expect(await view.findByText('Iron')).toBeTruthy();
    expect(view.queryByLabelText(refillLabel)).toBeNull();
    expect(view.queryByText(/Next:/)).toBeNull();
  });

  it('lets the shopper try the board again', async () => {
    let fail = true;
    const careApi = idleCareApi({
      dosage: jest.fn(async () => {
        if (fail) throw new Error('down');
        return rich({ prescriptionId: null, lowStock: null });
      }),
    });
    const view = renderDosage(careApi);
    expect(await view.findByText(careFailed)).toBeTruthy();
    fail = false;
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText(dosageDisclaimer)).toBeTruthy();
  });
});
