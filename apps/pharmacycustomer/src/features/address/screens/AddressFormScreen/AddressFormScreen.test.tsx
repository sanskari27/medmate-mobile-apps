import { act, fireEvent, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';

import { addressFixture } from '../../../../../test/address-fixture';
import {
  idleAddressApi,
  idleProfile,
  idleProfileApi,
  renderWithStore,
  signedInState,
} from '../../../../../test/render';
import { ApiError } from '../../../../services/api/problem';
import type { RootState } from '../../../../store/root.reducer';
import {
  addAddressTitle,
  addressBack,
  callOnArrivalLabel,
  customerNameLabel,
  customerNameRequired,
  customerNameUnsaved,
  detectLocationLabel,
  dontRingBellLabel,
  editAddressTitle,
  labelOther,
  labelWork,
  landmarkLabel,
  leaveWithSecurityLabel,
  liftNotWorkingLabel,
  line1Label,
  line1Required,
  line2Label,
  mapLabel,
  pinRequired,
  noteLabel,
  notePlaceholder,
  pinDenied,
  placeUnread,
  serviceNote,
  receiverNameLabel,
  receiverPhoneLabel,
  saveAndDeliver,
  useMyNumber,
} from '../../utils/copy';
import { pinMapTestId } from '../../components/PinMap/pin-map';
import { AddressFormScreen } from './AddressFormScreen';

const permission = jest.mocked(Location.requestForegroundPermissionsAsync);
const position = jest.mocked(Location.getCurrentPositionAsync);
const reverse = jest.mocked(Location.reverseGeocodeAsync);
const granted = { status: 'granted' } as Awaited<
  ReturnType<typeof Location.requestForegroundPermissionsAsync>
>;

function sheet(): RootState {
  return signedInState();
}

function namedSheet(displayName: string): RootState {
  const state = signedInState();
  state.auth.session!.account.displayName = displayName;
  return state;
}

function placeHit(
  city: string | null,
  postalCode: string | null,
  extra: Partial<Location.LocationGeocodedAddress> = {},
): Location.LocationGeocodedAddress {
  return {
    city,
    district: extra.district ?? 'Jayanagar',
    streetNumber: extra.streetNumber ?? null,
    street: extra.street ?? '7th Cross',
    subregion: extra.subregion ?? null,
    region: extra.region ?? null,
    postalCode,
    country: extra.country ?? null,
    name: extra.name ?? null,
    isoCountryCode: extra.isoCountryCode ?? null,
    timezone: extra.timezone ?? null,
    formattedAddress: extra.formattedAddress ?? null,
  };
}

function panMap(
  view: { getByTestId: (id: string) => unknown },
  latitude: number,
  longitude: number,
) {
  fireEvent(view.getByTestId(pinMapTestId), 'panDrag');
  fireEvent(view.getByTestId(pinMapTestId), 'regionChangeComplete', {
    latitude,
    longitude,
    latitudeDelta: 0.008,
    longitudeDelta: 0.008,
  });
}

beforeEach(() => {
  reverse.mockReset();
  reverse.mockResolvedValue([placeHit('Bengaluru', '560011')]);
});

describe('AddressFormScreen', () => {
  it('blocks an incomplete address, then saves a new one without delivering now', async () => {
    const onBack = jest.fn();
    const onDelivered = jest.fn();
    const created = addressFixture({ selected: false });
    const addressApi = idleAddressApi({ create: jest.fn(async () => created) });
    const view = renderWithStore(
      <AddressFormScreen address={null} pin={null} onBack={onBack} onDelivered={onDelivered} />,
      {
        addressApi,
        preloadedState: sheet(),
      },
    );

    expect(view.getByText(addAddressTitle)).toBeTruthy();
    expect(view.getByLabelText(detectLocationLabel)).toBeTruthy();
    fireEvent(view.getByLabelText(mapLabel), 'touchStart');
    fireEvent(view.getByLabelText(mapLabel), 'touchEnd');
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(view.getByText(line1Required)).toBeTruthy();
    expect(view.getByText(pinRequired)).toBeTruthy();
    expect(onBack).not.toHaveBeenCalled();

    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.changeText(view.getByLabelText(line2Label), '7th Cross');
    fireEvent.changeText(view.getByLabelText(landmarkLabel), 'Near Cool Joint');
    fireEvent.changeText(view.getByLabelText(receiverPhoneLabel), '9845012345');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha Rao');
    fireEvent.changeText(view.getByLabelText(receiverNameLabel), 'Priya Sharma');
    fireEvent.press(view.getByLabelText(useMyNumber));
    fireEvent.press(view.getByLabelText(labelWork));
    fireEvent.press(view.getByLabelText(labelOther));
    fireEvent.press(view.getByLabelText(callOnArrivalLabel));
    fireEvent.press(view.getByLabelText(leaveWithSecurityLabel));
    fireEvent.press(view.getByLabelText(dontRingBellLabel));
    fireEvent.press(view.getByLabelText(liftNotWorkingLabel));
    fireEvent.changeText(view.getByLabelText(noteLabel), `${'gate '.repeat(40)}${notePlaceholder}`);
    expect(view.getByText('140/140')).toBeTruthy();

    permission.mockResolvedValueOnce({ status: 'denied' } as typeof granted);
    fireEvent.press(view.getByLabelText(detectLocationLabel));
    expect(await view.findByText(pinDenied)).toBeTruthy();
    permission.mockResolvedValueOnce(granted);
    position.mockResolvedValueOnce({
      coords: { latitude: 12.93, longitude: 77.58 },
    } as Awaited<ReturnType<typeof Location.getCurrentPositionAsync>>);
    fireEvent.press(view.getByLabelText(detectLocationLabel));
    await waitFor(() => expect(reverse).toHaveBeenCalled());
    await act(async () => {
      await Promise.all(reverse.mock.results.map((result) => result.value as Promise<unknown>));
    });
    expect(view.queryByText(serviceNote)).toBeNull();
    panMap(view, 12.95, 77.61);
    await act(async () => {
      await Promise.all(reverse.mock.results.map((result) => result.value as Promise<unknown>));
    });
    expect(view.queryByText(serviceNote)).toBeNull();

    fireEvent.press(view.getByLabelText(saveAndDeliver));
    await waitFor(() => expect(addressApi.create).toHaveBeenCalled());
    expect(addressApi.create).toHaveBeenCalledWith(
      'access',
      expect.objectContaining({
        label: 'other',
        city: 'Bengaluru',
        pincode: '560011',
        line1: 'Flat 302',
        line2: '7th Cross, Jayanagar',
        landmark: 'Near Cool Joint',
        receiverPhone: '+919876543210',
        selected: true,
        latitude: 12.95,
        longitude: 77.61,
        callOnArrival: false,
        leaveWithSecurity: true,
      }),
    );
    expect(onBack).not.toHaveBeenCalled();
    expect(onDelivered).toHaveBeenCalledTimes(1);
  });

  it('updates a saved address and reports a rejected save', async () => {
    const onBack = jest.fn();
    const addressApi = idleAddressApi({
      update: jest.fn(async () => {
        throw new ApiError(
          400,
          'Bad request',
          'We deliver across Bengaluru (pincodes starting 560)',
        );
      }),
    });
    const view = renderWithStore(
      <AddressFormScreen
        address={addressFixture({
          landmark: 'Temple',
          riderNote: 'Ring',
          latitude: 12.9,
          longitude: 77.6,
          selected: true,
        })}
        pin={null}
        onBack={onBack}
      />,
      { addressApi, preloadedState: sheet() },
    );
    expect(view.getByText(editAddressTitle)).toBeTruthy();
    expect(view.queryByLabelText(customerNameLabel)).toBeNull();
    expect(view.queryByText(serviceNote)).toBeNull();
    fireEvent.press(view.getByLabelText(addressBack));
    expect(onBack).toHaveBeenCalledTimes(1);

    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(
      await view.findByText('We deliver across Bengaluru (pincodes starting 560)'),
    ).toBeTruthy();
    expect(addressApi.update).toHaveBeenCalledWith(
      'access',
      'address-1',
      expect.objectContaining({ selected: true, city: 'Bengaluru', pincode: '560011' }),
    );
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(reverse).not.toHaveBeenCalled();
  });

  it('returns to the list after saving an address that stays unselected', async () => {
    const onBack = jest.fn();
    const addressApi = idleAddressApi({
      update: jest.fn(async () => addressFixture({ selected: false })),
    });
    const view = renderWithStore(
      <AddressFormScreen
        address={addressFixture({ selected: false })}
        pin={null}
        onBack={onBack}
      />,
      { addressApi, preloadedState: sheet() },
    );
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    await waitFor(() => expect(onBack).toHaveBeenCalled());
    expect(addressApi.update).toHaveBeenCalledWith(
      'access',
      'address-1',
      expect.objectContaining({ selected: false }),
    );
  });

  it('reads the city from the opening pin and ignores an older lookup', async () => {
    let resolveFirst: (value: Location.LocationGeocodedAddress[]) => void = () => undefined;
    reverse.mockReset();
    reverse.mockImplementationOnce(
      () =>
        new Promise<Location.LocationGeocodedAddress[]>((resolve) => {
          resolveFirst = resolve;
        }),
    );
    reverse.mockResolvedValue([placeHit('Bengaluru', '560011')]);
    const onBack = jest.fn();
    const addressApi = idleAddressApi();
    const view = renderWithStore(
      <AddressFormScreen
        address={null}
        pin={{ latitude: 12.93, longitude: 77.58 }}
        onBack={onBack}
      />,
      { addressApi, preloadedState: sheet() },
    );
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.changeText(view.getByLabelText(line2Label), 'Old street');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha Rao');
    fireEvent.changeText(view.getByLabelText(receiverNameLabel), 'Priya Sharma');
    fireEvent.changeText(view.getByLabelText(receiverPhoneLabel), '9845012345');
    panMap(view, 12.95, 77.61);
    await act(async () => {
      await reverse.mock.results[1]?.value;
    });
    expect(view.queryByText(serviceNote)).toBeNull();
    await act(async () => {
      resolveFirst([placeHit('Mumbai', '400001', { street: 'Marine Drive' })]);
    });
    expect(view.queryByText(serviceNote)).toBeNull();
    expect(view.getByLabelText(line2Label).props.value).toBe('7th Cross, Jayanagar');
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    await waitFor(() => expect(addressApi.create).toHaveBeenCalled());
    expect(addressApi.create).toHaveBeenCalledWith(
      'access',
      expect.objectContaining({
        city: 'Bengaluru',
        pincode: '560011',
        line2: '7th Cross, Jayanagar',
        latitude: 12.95,
      }),
    );
  });

  it('keeps a pin outside Bengaluru from being saved', async () => {
    reverse.mockResolvedValue([placeHit('Mumbai', '400001')]);
    const addressApi = idleAddressApi();
    const view = renderWithStore(
      <AddressFormScreen address={null} pin={null} onBack={jest.fn()} />,
      { addressApi, preloadedState: sheet() },
    );
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.changeText(view.getByLabelText(line2Label), '7th Cross');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha Rao');
    fireEvent.changeText(view.getByLabelText(receiverNameLabel), 'Priya Sharma');
    fireEvent.changeText(view.getByLabelText(receiverPhoneLabel), '9845012345');
    panMap(view, 19.07, 72.87);
    await act(async () => {
      await Promise.all(reverse.mock.results.map((result) => result.value as Promise<unknown>));
    });
    expect(view.getByText(serviceNote)).toBeTruthy();
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(view.getAllByText(serviceNote)).toHaveLength(1);
    expect(addressApi.create).not.toHaveBeenCalled();
    reverse.mockResolvedValue([placeHit('Bengaluru', '560011')]);
    panMap(view, 12.97, 77.59);
    await act(async () => {
      await Promise.all(reverse.mock.results.map((result) => result.value as Promise<unknown>));
    });
    expect(view.queryByText(serviceNote)).toBeNull();
  });

  it('fills area and street from the pin and leaves flat and landmark', async () => {
    reverse.mockResolvedValue([
      placeHit('Bengaluru', '560034', { street: '80 Feet Road', district: 'Koramangala' }),
    ]);
    const addressApi = idleAddressApi({ create: jest.fn(async () => addressFixture()) });
    const view = renderWithStore(
      <AddressFormScreen
        address={null}
        pin={{ latitude: 12.93, longitude: 77.62 }}
        onBack={jest.fn()}
      />,
      { addressApi, preloadedState: sheet() },
    );
    await waitFor(() =>
      expect(view.getByLabelText(line2Label).props.value).toBe('80 Feet Road, Koramangala'),
    );
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.changeText(view.getByLabelText(line2Label), 'Typed street');
    fireEvent.changeText(view.getByLabelText(landmarkLabel), 'Near Cool Joint');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha Rao');
    fireEvent.changeText(view.getByLabelText(receiverNameLabel), 'Priya Sharma');
    fireEvent.changeText(view.getByLabelText(receiverPhoneLabel), '9845012345');
    reverse.mockResolvedValue([
      placeHit('Bengaluru', '560011', { street: '7th Cross', district: 'Jayanagar' }),
    ]);
    panMap(view, 12.95, 77.61);
    await waitFor(() =>
      expect(view.getByLabelText(line2Label).props.value).toBe('7th Cross, Jayanagar'),
    );
    expect(view.getByLabelText(line1Label).props.value).toBe('Flat 302');
    expect(view.getByLabelText(landmarkLabel).props.value).toBe('Near Cool Joint');
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    await waitFor(() => expect(addressApi.create).toHaveBeenCalled());
    expect(addressApi.create).toHaveBeenCalledWith(
      'access',
      expect.objectContaining({
        line1: 'Flat 302',
        line2: '7th Cross, Jayanagar',
        landmark: 'Near Cool Joint',
      }),
    );
  });

  it('asks the shopper to move the map when the pin cannot be read', async () => {
    reverse.mockRejectedValue(new Error('offline'));
    const view = renderWithStore(
      <AddressFormScreen
        address={null}
        pin={{ latitude: 12.97, longitude: 77.59 }}
        onBack={jest.fn()}
      />,
      { preloadedState: sheet() },
    );
    expect(await view.findByText(placeUnread)).toBeTruthy();
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(view.getAllByText(placeUnread)).toHaveLength(1);
  });

  it('asks to move the map when save happens before the pin is read', () => {
    reverse.mockImplementation(() => new Promise(() => undefined));
    const view = renderWithStore(
      <AddressFormScreen
        address={null}
        pin={{ latitude: 12.97, longitude: 77.59 }}
        onBack={jest.fn()}
      />,
      { preloadedState: sheet() },
    );
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.changeText(view.getByLabelText(line2Label), '7th Cross');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha Rao');
    fireEvent.changeText(view.getByLabelText(receiverNameLabel), 'Priya Sharma');
    fireEvent.changeText(view.getByLabelText(receiverPhoneLabel), '9845012345');
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(view.getByText(placeUnread)).toBeTruthy();
    expect(view.queryByText(serviceNote)).toBeNull();
  });

  it('asks for the customer name, copies it to the receiver, and keeps the rest of the profile', async () => {
    const stored = {
      ...idleProfile,
      email: 'asha@medmate.in',
      bloodGroup: 'O+' as const,
      emergencyName: 'Rahul',
      emergencyPhone: '+919845012345',
    };
    const profileApi = idleProfileApi({
      read: jest.fn(async () => stored),
      save: jest.fn(async () => ({ ...stored, displayName: 'Asha Rao' })),
    });
    const addressApi = idleAddressApi({ create: jest.fn(async () => addressFixture()) });
    const view = renderWithStore(
      <AddressFormScreen
        address={null}
        pin={{ latitude: 12.93, longitude: 77.58 }}
        onBack={jest.fn()}
      />,
      { addressApi, profileApi, preloadedState: sheet() },
    );
    await waitFor(() => expect(view.getByLabelText(line2Label).props.value).not.toBe(''));
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.press(view.getByLabelText(useMyNumber));
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(view.getByText(customerNameRequired)).toBeTruthy();
    expect(profileApi.save).not.toHaveBeenCalled();

    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'x'.repeat(90));
    expect(view.getByLabelText(customerNameLabel).props.value).toHaveLength(80);
    fireEvent.changeText(view.getByLabelText(customerNameLabel), ' Asha Rao ');
    expect(view.queryByText(customerNameRequired)).toBeNull();
    expect(view.getByLabelText(receiverNameLabel).props.value).toBe(' Asha Rao ');
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    await waitFor(() => expect(addressApi.create).toHaveBeenCalled());
    expect(profileApi.save).toHaveBeenCalledWith('access', {
      ...stored,
      displayName: 'Asha Rao',
      emergencyPhone: '9845012345',
    });
    expect(addressApi.create).toHaveBeenCalledWith(
      'access',
      expect.objectContaining({ receiverName: 'Asha Rao' }),
    );
    expect(view.store.getState().auth.session?.account.displayName).toBe('Asha Rao');
  });

  it('fills in a known name, keeps a different receiver, and does not save the name again', async () => {
    const profileApi = idleProfileApi();
    const addressApi = idleAddressApi({ create: jest.fn(async () => addressFixture()) });
    const view = renderWithStore(
      <AddressFormScreen
        address={null}
        pin={{ latitude: 12.93, longitude: 77.58 }}
        onBack={jest.fn()}
      />,
      { addressApi, profileApi, preloadedState: namedSheet('Asha Rao') },
    );
    await waitFor(() => expect(view.getByLabelText(line2Label).props.value).not.toBe(''));
    expect(view.getByLabelText(customerNameLabel).props.value).toBe('Asha Rao');
    expect(view.getByLabelText(receiverNameLabel).props.value).toBe('Asha Rao');
    fireEvent.changeText(view.getByLabelText(receiverNameLabel), 'Meera');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha Rao');
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.press(view.getByLabelText(useMyNumber));
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    await waitFor(() => expect(addressApi.create).toHaveBeenCalled());
    expect(addressApi.create).toHaveBeenCalledWith(
      'access',
      expect.objectContaining({ receiverName: 'Meera' }),
    );
    expect(profileApi.save).not.toHaveBeenCalled();
  });

  it('keeps the form and skips the address when the name cannot be saved', async () => {
    const profileApi = idleProfileApi({
      save: jest.fn(async () => {
        throw new Error('');
      }),
    });
    const addressApi = idleAddressApi();
    const view = renderWithStore(
      <AddressFormScreen
        address={null}
        pin={{ latitude: 12.93, longitude: 77.58 }}
        onBack={jest.fn()}
      />,
      { addressApi, profileApi, preloadedState: sheet() },
    );
    await waitFor(() => expect(view.getByLabelText(line2Label).props.value).not.toBe(''));
    fireEvent.changeText(view.getByLabelText(line1Label), 'Flat 302');
    fireEvent.changeText(view.getByLabelText(customerNameLabel), 'Asha');
    fireEvent.press(view.getByLabelText(useMyNumber));
    fireEvent.press(view.getByLabelText(saveAndDeliver));
    expect(await view.findByText(customerNameUnsaved)).toBeTruthy();
    expect(view.getByLabelText(line1Label).props.value).toBe('Flat 302');
    expect(addressApi.create).not.toHaveBeenCalled();
  });
});
