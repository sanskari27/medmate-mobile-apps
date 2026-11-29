import { fireEvent, waitFor } from '@testing-library/react-native';

import { idleProfileApi, renderWithStore, signedInState } from '../../../../../test/render';
import { initialProfileState } from '../../store/profile.slice';
import {
  areaLabel,
  interestFailed,
  interestSaved,
  ownerMobile,
  pharmacyName,
  registerInterest,
} from '../../utils/copy';
import { PartnerScreen } from './PartnerScreen';

describe('PartnerScreen', () => {
  it('registers a pharmacy', async () => {
    const profileApi = idleProfileApi();
    const view = renderWithStore(<PartnerScreen onBack={jest.fn()} />, {
      profileApi,
      preloadedState: signedInState(),
    });
    expect(view.getByLabelText(registerInterest)).toHaveProp('accessibilityState', {
      disabled: true,
    });
    fireEvent.changeText(view.getByLabelText(pharmacyName), ' Sri Sai ');
    fireEvent.changeText(view.getByLabelText(areaLabel), ' Jayanagar ');
    fireEvent.changeText(view.getByLabelText(ownerMobile), '98450 12345');
    fireEvent.press(view.getByLabelText(registerInterest));
    await waitFor(() => expect(view.getByText(interestSaved)).toBeTruthy());
    expect(profileApi.registerInterest).toHaveBeenCalledWith('access', {
      pharmacyName: 'Sri Sai',
      area: 'Jayanagar',
      phone: '9845012345',
    });
  });

  it('shows a failure and a busy submit', () => {
    const failed = renderWithStore(<PartnerScreen onBack={jest.fn()} />, {
      preloadedState: {
        ...signedInState(),
        profile: { ...initialProfileState, interestStatus: 'failed', interestError: 'No' },
      },
    });
    expect(failed.getByText('No')).toBeTruthy();
    const quiet = renderWithStore(<PartnerScreen onBack={jest.fn()} />, {
      preloadedState: {
        ...signedInState(),
        profile: { ...initialProfileState, interestStatus: 'failed', interestError: null },
      },
    });
    expect(quiet.getByText(interestFailed)).toBeTruthy();
    const busy = renderWithStore(<PartnerScreen onBack={jest.fn()} />, {
      profileApi: idleProfileApi({ registerInterest: jest.fn(() => new Promise(() => undefined)) }),
      preloadedState: signedInState(),
    });
    fireEvent.changeText(busy.getByLabelText(pharmacyName), 'Sri Sai');
    fireEvent.changeText(busy.getByLabelText(areaLabel), 'Jayanagar');
    fireEvent.changeText(busy.getAllByLabelText(ownerMobile)[0], '9845012345');
    fireEvent.press(busy.getByLabelText(registerInterest));
    expect(busy.getByLabelText(registerInterest)).toHaveProp('accessibilityState', {
      disabled: true,
    });
  });
});
