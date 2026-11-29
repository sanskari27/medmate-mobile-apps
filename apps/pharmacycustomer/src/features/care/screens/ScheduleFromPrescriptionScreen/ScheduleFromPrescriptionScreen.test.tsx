import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { idleCareApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { FamilyMember, Prescription } from '../../types/care';
import { addTime, careFailed, prescriptionEmpty, tryAgain } from '../../utils/copy';
import { ScheduleFromPrescriptionScreen } from './ScheduleFromPrescriptionScreen';

const Stack = createNativeStackNavigator();

function person(overrides: Partial<FamilyMember> = {}): FamilyMember {
  return {
    id: 'self',
    displayName: 'Priya',
    relation: 'self',
    ageYears: 34,
    birthday: null,
    conditions: [],
    allergies: [],
    mobile: null,
    consent: true,
    medicineCount: 0,
    dosesTakenToday: 0,
    dosesToday: 0,
    ...overrides,
  };
}

const prescription: Prescription = {
  id: 'rx',
  source: 'MedMate doctor',
  issuedOn: '2026-11-30',
  lines: [
    {
      id: 'line',
      productId: 'CARE1',
      name: 'Telma',
      doseLabel: '1 tablet',
      scheduled: false,
      rx: true,
    },
    { id: 'done', productId: null, name: 'Iron', doseLabel: '5 ml', scheduled: true, rx: false },
  ],
};

function renderRx(params: { prescriptionId?: string } | undefined, careApi = idleCareApi()) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="ScheduleFromPrescription"
          component={ScheduleFromPrescriptionScreen}
          initialParams={params}
        />
        <Stack.Screen name="Dosage" component={() => <Text>dosage home</Text>} />
      </Stack.Navigator>
    </NavigationContainer>,
    { careApi, preloadedState: signedInState() },
  );
}

describe('ScheduleFromPrescriptionScreen', () => {
  it('confirms the medicines that are still waiting', async () => {
    const schedule = jest.fn(async () => 1);
    const careApi = idleCareApi({
      prescriptions: jest.fn(async () => [
        { id: 'closed', source: 'Old', issuedOn: '2026-11-01', open: false },
        { id: 'rx', source: 'MedMate doctor', issuedOn: '2026-11-30', open: true },
      ]),
      prescription: jest.fn(async () => prescription),
      family: jest.fn(async () => ({
        today: '2026-11-30',
        members: [person(), person({ id: 'amma', displayName: 'Amma', relation: 'mother' })],
      })),
      schedule,
    });
    const view = renderRx(undefined, careApi);
    expect(await view.findByText('From MedMate doctor, 30 Nov')).toBeTruthy();
    expect(view.getByText('Rx')).toBeTruthy();
    expect(view.getByText('Already scheduled')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Amma'));
    fireEvent.press(view.getAllByLabelText('Telma')[0]);
    fireEvent.press(view.getByLabelText('Confirm 0 medicines and start reminders'));
    expect(view.getByText(careFailed)).toBeTruthy();
    fireEvent.press(view.getAllByLabelText('Telma')[0]);
    fireEvent.changeText(view.getAllByLabelText('For how many days')[0], '5');
    fireEvent.changeText(
      view.getAllByLabelText('Tablets or doses you have for this course')[0],
      '5',
    );
    fireEvent.press(view.getAllByLabelText('Afternoon 1:00 pm')[0]);
    fireEvent.press(view.getAllByLabelText(addTime)[0]);
    fireEvent.press(view.getAllByLabelText('Before food')[0]);
    fireEvent.press(view.getByLabelText('Confirm 1 medicine and start reminders'));
    expect(await view.findByText('dosage home')).toBeTruthy();
    expect(schedule).toHaveBeenCalled();
  });

  it('stays on the prescription when confirm fails', async () => {
    const careApi = idleCareApi({
      prescription: jest.fn(async () => prescription),
      family: jest.fn(async () => ({ today: '2026-11-30', members: [person()] })),
      schedule: jest.fn(async () => {
        throw new Error('down');
      }),
    });
    const view = renderRx({ prescriptionId: 'rx' }, careApi);
    expect(await view.findAllByText('Telma')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Confirm 1 medicine and start reminders'));
    expect(await view.findByText(careFailed)).toBeTruthy();
  });

  it('hides confirm when nobody is on the family list', async () => {
    const careApi = idleCareApi({
      prescription: jest.fn(async () => prescription),
      family: jest.fn(async () => ({ today: '2026-11-30', members: [] })),
    });
    const view = renderRx({ prescriptionId: 'rx' }, careApi);
    expect(await view.findAllByText('Telma')).toBeTruthy();
    expect(view.queryByLabelText(/Confirm/)).toBeNull();
    fireEvent.press(view.getByLabelText('Back'));
  });

  it('shows an empty schedule and retries a failed read', async () => {
    let fail = true;
    const careApi = idleCareApi({
      prescriptions: jest.fn(async () => {
        if (fail) throw new Error('down');
        return [];
      }),
      family: jest.fn(async () => ({ today: '2026-11-30', members: [] })),
    });
    const view = renderRx(undefined, careApi);
    expect(await view.findByText(careFailed)).toBeTruthy();
    fail = false;
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText(prescriptionEmpty)).toBeTruthy();
  });
});
