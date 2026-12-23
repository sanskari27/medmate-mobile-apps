import { fireEvent, renderHook, within } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { KeyboardAvoidingView, Text } from 'react-native';

import { idleCareApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { FamilyMember } from '../../types/care';
import { dayChoiceLabel, localToday, parseIso } from '../../utils/birthday';
import {
  addToFamily,
  careFailed,
  consentRequired,
  fullNameLabel,
  saveMember,
  tryAgain,
} from '../../utils/copy';
import { useDosageStyles } from '../DosageScreen/DosageScreen.styles';
import { FamilyMemberScreen } from './FamilyMemberScreen';

const Stack = createNativeStackNavigator();

function person(overrides: Partial<FamilyMember> = {}): FamilyMember {
  return {
    id: 'amma',
    displayName: 'Amma',
    relation: 'mother',
    ageYears: 62,
    birthday: null,
    conditions: ['diabetes'],
    allergies: [],
    mobile: null,
    consent: true,
    medicineCount: 1,
    dosesTakenToday: 0,
    dosesToday: 0,
    ...overrides,
  };
}

function renderMember(
  params: { memberId?: string } | undefined,
  family = idleCareApi().family,
  create = idleCareApi().createMember,
  update = idleCareApi().updateMember,
) {
  return renderWithStore(
    <NavigationContainer
      initialState={{ index: 1, routes: [{ name: 'Family' }, { name: 'FamilyMember', params }] }}
    >
      <Stack.Navigator>
        <Stack.Screen name="Family" component={() => <Text>family home</Text>} />
        <Stack.Screen name="FamilyMember" component={FamilyMemberScreen} />
      </Stack.Navigator>
    </NavigationContainer>,
    {
      careApi: idleCareApi({ family, createMember: create, updateMember: update }),
      preloadedState: signedInState(),
    },
  );
}

describe('FamilyMemberScreen', () => {
  it('adds a person with an age, then a birthday', async () => {
    const createMember = jest.fn(async () => person());
    const view = renderMember(undefined, idleCareApi().family, createMember);
    fireEvent.press(await view.findByLabelText(addToFamily));
    expect(view.getByText('Name is required')).toBeTruthy();
    expect(view.getByText('Age or birthday is required')).toBeTruthy();
    expect(view.getByText(consentRequired)).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(fullNameLabel), 'Amma');
    expect(view.queryByText('Name is required')).toBeNull();
    expect(view.getByText('Age or birthday is required')).toBeTruthy();
    expect(view.getByText(consentRequired)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Someone else'));
    fireEvent.press(view.getByLabelText('Father'));
    fireEvent.changeText(view.getByLabelText('Age in years'), '62');
    fireEvent.press(view.getByLabelText('My father knows I am adding their health details'));
    fireEvent.press(view.getByLabelText('Diabetes'));
    fireEvent.press(view.getByLabelText('Diabetes'));
    fireEvent.press(view.getByLabelText('Penicillin'));
    fireEvent.changeText(view.getByLabelText('Their mobile number (optional)'), '9845012345');
    fireEvent.press(view.getByLabelText('Birthday'));
    const today = parseIso(localToday());
    if (!today) throw new Error('today');
    fireEvent.press(view.getAllByLabelText('Birthday').at(-1) ?? view.getByLabelText('Birthday'));
    fireEvent.press(view.getByLabelText(dayChoiceLabel({ ...today, day: 1 })));
    fireEvent.press(view.getByLabelText('Age'));
    fireEvent.press(view.getByLabelText(addToFamily));
    expect(await view.findByText('family home')).toBeTruthy();
    expect(createMember).toHaveBeenCalled();
  });

  it('edits the account holder and another person', async () => {
    const updateMember = jest.fn(async () =>
      person({ relation: 'self', id: 'self', displayName: 'Priya' }),
    );
    const family = jest
      .fn()
      .mockResolvedValueOnce({
        today: '2026-11-30',
        members: [person({ id: 'self', displayName: 'Priya', relation: 'self', ageYears: null })],
      })
      .mockResolvedValueOnce({
        today: '2026-11-30',
        members: [person({ birthday: '1964-01-02', ageYears: null })],
      });
    const self = renderMember(
      { memberId: 'self' },
      family,
      idleCareApi().createMember,
      updateMember,
    );
    expect(await self.findByText('You')).toBeTruthy();
    fireEvent.changeText(self.getByLabelText(fullNameLabel), 'Priya Sharma');
    fireEvent.press(self.getByLabelText(saveMember));
    expect(await self.findByText('family home')).toBeTruthy();

    const other = renderMember(
      { memberId: 'amma' },
      family,
      idleCareApi().createMember,
      updateMember,
    );
    expect(await other.findByDisplayValue('Amma')).toBeTruthy();
    fireEvent.press(other.getByLabelText(saveMember));
    expect(await other.findByText('family home')).toBeTruthy();
  });

  it('shows a failure when the person is missing or the list fails', async () => {
    let fail = true;
    const family = jest.fn(async () => {
      if (fail) throw new Error('down');
      return { today: '2026-11-30', members: [person()] };
    });
    const updateMember = jest.fn(async () => {
      throw new Error('down');
    });
    const missing = renderMember(
      { memberId: 'nope' },
      jest.fn(async () => ({ today: '2026-11-30', members: [] })),
    );
    expect(await missing.findByText(careFailed)).toBeTruthy();
    fireEvent.press(missing.getByLabelText('Back'));

    const failed = renderMember(
      { memberId: 'amma' },
      family,
      idleCareApi().createMember,
      updateMember,
    );
    expect(await failed.findByText(careFailed)).toBeTruthy();
    fail = false;
    fireEvent.press(failed.getByLabelText(tryAgain));
    expect(await failed.findByDisplayValue('Amma')).toBeTruthy();
    fireEvent.press(failed.getByLabelText(saveMember));
    expect(await failed.findByText(careFailed)).toBeTruthy();
  });

  it('lifts the save bar with the keyboard', async () => {
    const view = renderMember(undefined);
    await view.findByLabelText(addToFamily);
    const lifted = view.UNSAFE_getByType(KeyboardAvoidingView);
    expect(lifted.props.behavior).toBe('padding');
    expect(within(lifted).getByLabelText(addToFamily)).toBeTruthy();
    // Padding does not move an absolute child, so the bar must stay in the layout.
    expect(renderHook(useDosageStyles).result.current.footer).not.toHaveProperty('position');
  });
});
