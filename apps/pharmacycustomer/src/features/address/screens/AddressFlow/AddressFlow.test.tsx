import { fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';

import { addressFixture } from '../../../../../test/address-fixture';
import { renderWithStore, signedInState } from '../../../../../test/render';
import type { AddressState } from '../../store/address.slice';
import type { RootState } from '../../../../store/root.reducer';
import {
  addAddressLabel,
  addAddressTitle,
  addressBack,
  addressHeadingAccent,
  addressLoading,
  editAddressTitle,
  labelHome,
  tryAgain,
} from '../../utils/copy';
import { AddressFlow } from './AddressFlow';

function state(address: AddressState): RootState {
  return { ...signedInState(), address };
}

function renderFlow(address: AddressState) {
  return renderWithStore(
    <NavigationContainer>
      <AddressFlow />
    </NavigationContainer>,
    { preloadedState: state(address) },
  );
}

describe('AddressFlow', () => {
  it('shows a loading line, then a failure, then the list and the form', async () => {
    const loading = renderFlow({
      status: 'loading',
      items: [],
      error: null,
      awaitingPick: false,
      dismissible: false,
    });
    expect(loading.getByText(addressLoading)).toBeTruthy();

    const idle = renderFlow({
      status: 'idle',
      items: [],
      error: null,
      awaitingPick: false,
      dismissible: false,
    });
    expect(idle.getByText(addressLoading)).toBeTruthy();

    const blank = renderFlow({
      status: 'failed',
      items: [],
      error: null,
      awaitingPick: false,
      dismissible: false,
    });
    expect(blank.getByText(addressLoading)).toBeTruthy();

    const view = renderFlow({
      status: 'failed',
      items: [],
      error: 'Addresses could not be loaded',
      awaitingPick: false,
      dismissible: false,
    });
    expect(view.getByText('Addresses could not be loaded')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText(addressHeadingAccent)).toBeTruthy();

    fireEvent.press(view.getByLabelText(addAddressLabel));
    expect(view.getByText(addAddressTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addressBack));
    expect(view.getByText(addressHeadingAccent)).toBeTruthy();
  });

  it('opens a saved address for editing', () => {
    const view = renderFlow({
      status: 'ready',
      items: [addressFixture()],
      error: null,
      awaitingPick: false,
      dismissible: false,
    });
    fireEvent.press(view.getByLabelText(`Edit ${labelHome}`));
    expect(view.getByText(editAddressTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addressBack));
    expect(view.getByText(addressHeadingAccent)).toBeTruthy();
  });

  it('closes when opened over Home', () => {
    const onClose = jest.fn();
    const view = renderWithStore(
      <NavigationContainer>
        <AddressFlow onClose={onClose} />
      </NavigationContainer>,
      {
        preloadedState: state({
          status: 'ready',
          items: [addressFixture()],
          error: null,
          awaitingPick: false,
          dismissible: false,
        }),
      },
    );
    fireEvent.press(view.getByLabelText(addressBack));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
