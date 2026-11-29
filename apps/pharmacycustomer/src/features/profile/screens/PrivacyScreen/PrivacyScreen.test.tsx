import { act, fireEvent, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { AppState, Linking } from 'react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import { idleProfileApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialAddressState } from '../../../address/store/address.slice';
import { initialProfileState } from '../../store/profile.slice';
import {
  allowedLabel,
  askMeLabel,
  correctDetails,
  deleteAccount,
  keepAccount,
  privacyHeadline,
  privacyPolicy,
  termsAndConditions,
} from '../../utils/copy';
import { PrivacyScreen } from './PrivacyScreen';

describe('PrivacyScreen', () => {
  it('toggles permissions and consents, then downloads and deletes', async () => {
    const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const listeners: ((state: string) => void)[] = [];
    const remove = jest.fn();
    const appState = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((type, listener) => {
        if (type === 'change') listeners.push(listener as (state: string) => void);
        return { remove };
      });
    jest.mocked(Location.getForegroundPermissionsAsync).mockRejectedValueOnce(new Error('missing'));
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({
      status: 'granted',
      canAskAgain: true,
    } as never);
    const onEdit = jest.fn();
    const onPolicy = jest.fn();
    const onTerms = jest.fn();
    const profileApi = idleProfileApi();
    const view = renderWithStore(
      <PrivacyScreen onBack={jest.fn()} onEdit={onEdit} onPolicy={onPolicy} onTerms={onTerms} />,
      {
        profileApi,
        preloadedState: {
          ...signedInState(),
          address: { ...initialAddressState, items: [addressFixture()] },
          profile: {
            ...initialProfileState,
            status: 'ready',
            profile: {
              displayName: 'Asha',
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
      },
    );
    expect(view.getByText(privacyHeadline)).toBeTruthy();
    expect(await view.findByText('1 of 6 filled')).toBeTruthy();
    expect(view.getByText('1 address')).toBeTruthy();
    expect((await view.findAllByText(allowedLabel)).length).toBeGreaterThan(0);
    expect(view.getAllByText(askMeLabel).length).toBeGreaterThan(0);
    fireEvent.press(view.getByLabelText('Location'));
    await waitFor(() => expect(view.getAllByText(allowedLabel).length).toBeGreaterThan(1));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const notifications = require('expo-notifications') as typeof import('expo-notifications');
    jest.mocked(notifications.requestPermissionsAsync).mockRejectedValueOnce(new Error('missing'));
    fireEvent.press(view.getByLabelText('Notifications'));
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.press(view.getByLabelText('Camera'));
    expect(settings).toHaveBeenCalled();
    await act(async () => {
      listeners.forEach((listener) => listener('background'));
      listeners.forEach((listener) => listener('active'));
    });
    fireEvent(view.getByLabelText('Health information consent'), 'valueChange', false);
    fireEvent(view.getByLabelText('Offers and reminders consent'), 'valueChange', true);
    await waitFor(() => expect(profileApi.savePrivacy).toHaveBeenCalled());
    fireEvent.press(
      view.getByLabelText(`${correctDetails}. Edit your name, birthday and health details`),
    );
    fireEvent.press(view.getByLabelText(privacyPolicy));
    fireEvent.press(view.getByLabelText(termsAndConditions));
    expect(onEdit).toHaveBeenCalled();
    expect(onPolicy).toHaveBeenCalled();
    expect(onTerms).toHaveBeenCalled();
    fireEvent.press(view.getByLabelText('Delete my account. Erase your account and personal data'));
    fireEvent.press(view.getByLabelText(keepAccount));
    fireEvent.press(view.getByLabelText('Delete my account. Erase your account and personal data'));
    fireEvent.press(view.getByLabelText(deleteAccount));
    await waitFor(() => expect(profileApi.remove).toHaveBeenCalled());
    view.unmount();
    expect(remove).toHaveBeenCalled();
    const signedOut = renderWithStore(
      <PrivacyScreen
        onBack={jest.fn()}
        onEdit={jest.fn()}
        onPolicy={jest.fn()}
        onTerms={jest.fn()}
      />,
    );
    expect(signedOut.getByText('Not loaded')).toBeTruthy();
    expect(signedOut.getByText('0 addresses')).toBeTruthy();
    let finish: (value: unknown) => void = () => undefined;
    jest.mocked(Location.getForegroundPermissionsAsync).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }) as never,
    );
    const pending = renderWithStore(
      <PrivacyScreen
        onBack={jest.fn()}
        onEdit={jest.fn()}
        onPolicy={jest.fn()}
        onTerms={jest.fn()}
      />,
    );
    pending.unmount();
    await act(async () => {
      finish({ status: 'denied', canAskAgain: true });
    });
    settings.mockRestore();
    appState.mockRestore();
  });
});
