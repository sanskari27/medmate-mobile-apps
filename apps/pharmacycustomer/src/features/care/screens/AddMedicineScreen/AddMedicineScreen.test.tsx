import { fireEvent, waitForElementToBeRemoved } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { idleCareApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialCareState } from '../../store/care.slice';
import type { FamilyMember, Medicine } from '../../types/care';
import { dayChoiceLabel, localToday, monthNames, parseIso } from '../../utils/birthday';
import {
  addToSchedule,
  careFailed,
  endsBeforeStarts,
  foundInCatalogue,
  medicineNameLabel,
  medicineNameRequired,
  nextMonth,
  previousMonth,
  saveMedicine,
  timeRequired,
  whoRequired,
} from '../../utils/copy';
import { AddMedicineScreen } from './AddMedicineScreen';

const Stack = createNativeStackNavigator();

function pickCalendarDay(view: ReturnType<typeof renderAdd>, field: string, iso: string) {
  const target = parseIso(iso);
  if (!target) throw new Error(iso);
  fireEvent.press(view.getByLabelText(field));
  const title = `${monthNames[target.month - 1]} ${target.year}`;
  for (let step = 0; step < 36 && view.queryByText(title) === null; step += 1) {
    const heading = monthNames
      .flatMap((name) =>
        [target.year - 1, target.year, target.year + 1].map((year) => `${name} ${year}`),
      )
      .find((label) => view.queryByText(label) !== null);
    if (!heading) throw new Error('calendar');
    const split = heading.lastIndexOf(' ');
    const year = Number(heading.slice(split + 1));
    const month = monthNames.indexOf(heading.slice(0, split) as (typeof monthNames)[number]) + 1;
    const later = year * 12 + month < target.year * 12 + target.month;
    fireEvent.press(view.getByLabelText(later ? nextMonth : previousMonth));
  }
  fireEvent.press(view.getByLabelText(dayChoiceLabel(target)));
}

function shiftIso(iso: string, days: number): string {
  const parsed = parseIso(iso);
  if (!parsed) throw new Error(iso);
  return localToday(new Date(parsed.year, parsed.month - 1, parsed.day + days));
}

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
    await waitForElementToBeRemoved(() => view.queryByLabelText('Telma-R'));
    fireEvent.press(view.getByLabelText('Amma'));
    fireEvent.press(view.getByLabelText('2 tablets'));
    fireEvent.press(view.getByLabelText('Evening 6:00 pm'));
    fireEvent.press(view.getByLabelText('Evening 6:00 pm'));
    fireEvent.press(view.getByLabelText('Before food'));
    fireEvent.press(view.getAllByLabelText('T')[0]);
    fireEvent.press(view.getByLabelText('5 days'));
    pickCalendarDay(view, 'Starts', localToday());
    pickCalendarDay(view, 'Ends (optional)', shiftIso(localToday(), 4));
    fireEvent.press(view.getByLabelText('Ongoing'));
    fireEvent.changeText(view.getByLabelText('Units in stock'), '4');
    fireEvent.press(view.getByLabelText('Dose reminders'));
    fireEvent.changeText(view.getByLabelText('Note (optional)'), 'evening');
    fireEvent.changeText(view.getByLabelText(medicineNameLabel), ' ');
    fireEvent.press(view.getByLabelText(addToSchedule));
    expect(view.getByText(medicineNameRequired)).toBeTruthy();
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

    const broken = renderAdd(
      { scheduleId: 'med' },
      idleCareApi({
        medicine: jest.fn(async () => medicine({ startsOn: 'bad', endsOn: 'also-bad' })),
      }),
    );
    expect(await broken.findByDisplayValue('Telma')).toBeTruthy();
    fireEvent.press(broken.getByLabelText(saveMedicine));
    expect(broken.getByText('Start date is not valid')).toBeTruthy();
    expect(broken.getByText('End date is not valid')).toBeTruthy();
    pickCalendarDay(broken, 'Starts', localToday());
    pickCalendarDay(broken, 'Ends (optional)', localToday());
  });

  it('shows every missing field when add to schedule is tapped', async () => {
    const view = renderAdd(undefined);
    expect(await view.findByLabelText(medicineNameLabel)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Morning 8:00 am'));
    fireEvent.changeText(view.getByLabelText('Units in stock'), '-1');
    fireEvent.press(view.getByLabelText(addToSchedule));
    expect(view.getByText(whoRequired)).toBeTruthy();
    expect(view.getByText(medicineNameRequired)).toBeTruthy();
    expect(view.getByText(timeRequired)).toBeTruthy();
    expect(view.getByText('Stock cannot be negative')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(medicineNameLabel), 'Telma');
    expect(view.queryByText(medicineNameRequired)).toBeNull();
    expect(view.getByText(whoRequired)).toBeTruthy();
  });

  it('asks for an end on or after the start', async () => {
    const view = renderAdd({ memberId: 'self' });
    expect(await view.findByLabelText(medicineNameLabel)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(medicineNameLabel), 'Telma');
    pickCalendarDay(view, 'Starts', localToday());
    pickCalendarDay(view, 'Ends (optional)', localToday());
    pickCalendarDay(view, 'Starts', shiftIso(localToday(), 2));
    expect(view.getByText(endsBeforeStarts)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addToSchedule));
    expect(view.queryByText('dosage home')).toBeNull();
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
