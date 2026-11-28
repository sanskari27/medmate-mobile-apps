import { fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { idleCareApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialCareState } from '../../store/care.slice';
import type { FamilyMember, Medicine } from '../../types/care';
import {
  addToSchedule,
  careFailed,
  foundInCatalogue,
  medicineNameLabel,
  saveMedicine,
} from '../../utils/copy';
import { AddMedicineScreen } from './AddMedicineScreen';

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

function medicine(overrides: Partial<Medicine> = {}): Medicine {
  return {
    id: 'med',
    memberId: 'self',
    productId: null,
    name: 'Telma',
    doseAmount: 1,
    doseUnit: 'tablet',
    food: 'after',
    weekdays: '1111111',
    startsOn: '2026-11-30',
    endsOn: null,
    stockUnits: 4,
    unitsPerDose: 1,
    reminders: true,
    note: null,
    times: ['08:00'],
    supplyDays: 4,
    ...overrides,
  };
}

function renderAdd(
  params: { scheduleId?: string; memberId?: string } | undefined,
  careApi = idleCareApi(),
  care = initialCareState,
) {
  return renderWithStore(
    <NavigationContainer
      initialState={{
        index: 1,
        routes: [{ name: 'Dosage' }, { name: 'AddMedicine', params }],
      }}
    >
      <Stack.Navigator>
        <Stack.Screen name="Dosage" component={() => <Text>dosage home</Text>} />
        <Stack.Screen name="AddMedicine" component={AddMedicineScreen} />
      </Stack.Navigator>
    </NavigationContainer>,
    { careApi, preloadedState: { ...signedInState(), care } },
  );
}

describe('AddMedicineScreen', () => {
  it('looks up a catalogue medicine and adds it to the schedule', async () => {
    const search = jest
      .fn()
      .mockResolvedValueOnce([
        {
          productId: 'CARE1',
          name: 'Telma-R',
          price: 10,
          image: null,
          rxRequired: true,
          marketerName: null,
          pack: null,
          productForm: null,
          composition: null,
          onlineMrp: null,
          onlinePrice: null,
        },
        {
          productId: 'CARE2',
          name: 'Telma 40',
          price: 12,
          image: null,
          rxRequired: false,
          marketerName: null,
          pack: null,
          productForm: null,
          composition: null,
          onlineMrp: null,
          onlinePrice: null,
        },
      ])
      .mockRejectedValueOnce(new Error('down'));
    const careApi = idleCareApi({
      family: jest.fn(async () => ({
        today: '2026-11-30',
        members: [person(), person({ id: 'amma', displayName: 'Amma', relation: 'mother' })],
      })),
      search,
    });
    const view = renderAdd({ memberId: 'self' }, careApi);
    const name = await view.findByLabelText(medicineNameLabel);
    fireEvent.changeText(name, 'T');
    expect(search).not.toHaveBeenCalled();
    fireEvent.changeText(name, 'Te');
    expect(await view.findByLabelText('Telma-R')).toBeTruthy();
    expect(view.getByLabelText('Telma 40')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Telma-R'));
    expect(view.getByText(foundInCatalogue)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(medicineNameLabel), 'Telma');
    expect(view.queryByText(foundInCatalogue)).toBeNull();
    await waitFor(() => expect(view.queryByLabelText('Telma-R')).toBeNull());
    fireEvent.press(view.getByLabelText('Amma'));
    fireEvent.press(view.getByLabelText('2 tablets'));
    fireEvent.press(view.getByLabelText('Evening 6:00 pm'));
    fireEvent.press(view.getByLabelText('Evening 6:00 pm'));
    fireEvent.press(view.getByLabelText('Before food'));
    fireEvent.press(view.getAllByLabelText('T')[0]);
    fireEvent.press(view.getByLabelText('5 days'));
    fireEvent.changeText(view.getByLabelText('Starts'), '2026-11-30');
    fireEvent.changeText(view.getByLabelText('Ends (optional)'), '2026-12-04');
    fireEvent.changeText(view.getByLabelText('Ends (optional)'), '');
    fireEvent.changeText(view.getByLabelText('Units in stock'), '4');
    fireEvent.press(view.getByLabelText('Dose reminders'));
    fireEvent.changeText(view.getByLabelText('Note (optional)'), 'evening');
    fireEvent.changeText(view.getByLabelText(medicineNameLabel), ' ');
    fireEvent.press(view.getByLabelText(addToSchedule));
    expect(view.getAllByText(careFailed).length).toBeGreaterThan(0);
    fireEvent.changeText(view.getByLabelText(medicineNameLabel), 'Telma');
    fireEvent.press(view.getByLabelText(addToSchedule));
    expect(await view.findByText('dosage home')).toBeTruthy();
    expect(careApi.createMedicine).toHaveBeenCalled();
  });

  it('saves an existing medicine and can retry a failed read', async () => {
    let fail = false;
    const careApi = idleCareApi({
      medicine: jest.fn(async (_token: string, id: string) => {
        if (fail) throw new Error('down');
        return medicine({ id });
      }),
      updateMedicine: jest.fn(async () => {
        throw new Error('down');
      }),
    });
    const mismatch = renderAdd({ scheduleId: 'med' }, careApi, {
      ...initialCareState,
      medicine: medicine({ id: 'other', name: 'Other' }),
    });
    expect(await mismatch.findByDisplayValue('Telma')).toBeTruthy();
    fireEvent.press(mismatch.getByLabelText('Back'));

    fail = true;
    const failed = renderAdd({ scheduleId: 'missing' }, careApi);
    expect(await failed.findByText(careFailed)).toBeTruthy();
    fail = false;
    fireEvent.press(failed.getByLabelText('Loading dosage'));
    expect(await failed.findByDisplayValue('Telma')).toBeTruthy();
    fireEvent.press(failed.getByLabelText(saveMedicine));
    expect(await failed.findByText(careFailed)).toBeTruthy();
  });

  it('still opens the form when the family list fails', async () => {
    const careApi = idleCareApi({
      family: jest.fn(async () => {
        throw new Error('down');
      }),
    });
    const view = renderAdd(undefined, careApi);
    expect(await view.findByText(careFailed)).toBeTruthy();
    expect(view.getByLabelText(medicineNameLabel)).toBeTruthy();
  });
});
