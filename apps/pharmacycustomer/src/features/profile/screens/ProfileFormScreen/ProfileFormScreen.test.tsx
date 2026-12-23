import { fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../../care/components/BirthdayField/BirthdayField', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactNative = require('react-native') as typeof import('react-native');
  return {
    BirthdayField: ({ label, onChange }: { label: string; onChange: (value: string) => void }) => (
      <ReactNative.Pressable accessibilityLabel={label} onPress={() => onChange('1990-01-02')}>
        <ReactNative.Text>{label}</ReactNative.Text>
      </ReactNative.Pressable>
    ),
  };
});

import { idleProfileApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialProfileState } from '../../store/profile.slice';
import {
  aboutYou,
  allergyPlaceholder,
  dateOfBirth,
  editProfileTitle,
  emailOptional,
  emergencyMobile,
  emergencyName,
  fullName,
  noChangesYet,
  saveProfile,
  savedSync,
} from '../../utils/copy';
import { ProfileFormScreen } from './ProfileFormScreen';

describe('ProfileFormScreen', () => {
  it('saves a changed profile and opens privacy', async () => {
    const onPrivacy = jest.fn();
    const saved = {
      displayName: 'Asha Rao',
      email: 'asha@medmate.in',
      birthday: '1992-04-02',
      gender: 'female' as const,
      bloodGroup: 'O+' as const,
      allergies: ['penicillin' as const],
      allergyNote: 'ibuprofen',
      emergencyName: 'Rahul',
      emergencyPhone: '9845012345',
    };
    const profileApi = idleProfileApi({
      read: jest.fn(async () => saved),
      save: jest.fn(async () => ({ ...saved, displayName: 'Asha N Rao' })),
    });
    const view = renderWithStore(<ProfileFormScreen onBack={jest.fn()} onPrivacy={onPrivacy} />, {
      profileApi,
      preloadedState: {
        ...signedInState(),
        profile: {
          ...initialProfileState,
          status: 'ready',
          profile: saved,
          saveError: 'Could not save',
        },
      },
    });
    expect(view.getByText(editProfileTitle)).toBeTruthy();
    expect(view.getByText(aboutYou)).toBeTruthy();
    expect(view.getByText('Could not save')).toBeTruthy();
    expect(view.getByLabelText(noChangesYet)).toBeTruthy();
    fireEvent.press(view.getByLabelText(savedSync));
    expect(onPrivacy).toHaveBeenCalled();
    fireEvent.changeText(view.getByLabelText(fullName), 'Asha N Rao');
    fireEvent.changeText(view.getByLabelText(emailOptional), 'asha@example.com');
    fireEvent.press(view.getByLabelText(dateOfBirth));
    fireEvent.press(view.getByLabelText('Female'));
    fireEvent.press(view.getByLabelText('Female'));
    fireEvent.press(view.getByLabelText('O+'));
    fireEvent.press(view.getByLabelText('O+'));
    fireEvent.press(view.getByLabelText('Penicillin'));
    fireEvent.press(view.getByLabelText('None known'));
    fireEvent.changeText(view.getByLabelText(allergyPlaceholder), 'dust');
    fireEvent.changeText(view.getByLabelText(emergencyName), 'Meera');
    fireEvent.changeText(view.getByLabelText(emergencyMobile), '9845011111');
    fireEvent.press(view.getByLabelText(saveProfile));
    await waitFor(() => expect(profileApi.save).toHaveBeenCalled());
  });

  it('loads a blank profile', async () => {
    const view = renderWithStore(<ProfileFormScreen onBack={jest.fn()} onPrivacy={jest.fn()} />, {
      preloadedState: signedInState(),
    });
    expect(view.getByLabelText(noChangesYet)).toBeTruthy();
    expect(view.getAllByText('+91 98765 43210')).toHaveLength(1);
    await waitFor(() => expect(view.store.getState().profile.status).toBe('ready'));
    const saving = renderWithStore(<ProfileFormScreen onBack={jest.fn()} onPrivacy={jest.fn()} />, {
      preloadedState: {
        ...signedInState(),
        profile: {
          ...initialProfileState,
          status: 'ready',
          saving: true,
          profile: {
            displayName: '',
            email: null,
            birthday: null,
            gender: null,
            bloodGroup: null,
            allergies: [],
            allergyNote: null,
            emergencyName: null,
            emergencyPhone: null,
          },
        },
      },
    });
    fireEvent.changeText(saving.getByLabelText(fullName), 'Asha');
    expect(saving.getByLabelText(saveProfile)).toHaveProp('accessibilityState', { disabled: true });
    renderWithStore(<ProfileFormScreen onBack={jest.fn()} onPrivacy={jest.fn()} />);
  });
});
