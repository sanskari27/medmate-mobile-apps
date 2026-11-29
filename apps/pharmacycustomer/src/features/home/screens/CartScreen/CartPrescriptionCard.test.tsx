import { fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { Modal } from 'react-native';

import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { createPrescriptionApi } from '../../../prescriptions/api/prescription.api';
import { ApiError } from '../../../../services/api/problem';
import {
  cartRxAttached,
  cartRxMethodTitle,
  cartRxPendingBody,
  cartSelectRx,
  cartSelectRxEmpty,
  cartSelectRxFailed,
  cartUploadRx,
  cartUploadRxPrompt,
  tryAgain,
} from '../../utils/copy';
import { CartPrescriptionCard, type CartPrescriptionCardProps } from './CartPrescriptionCard';

jest.mock('../../../prescriptions/api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

const approved = {
  id: 'rx-ok',
  customerPhone: '+919800000000',
  fileName: 'verified-rx.pdf',
  contentType: 'application/pdf',
  status: 'approved' as const,
  createdAt: '2026-11-20T10:00:00Z',
  reviewedAt: '2026-11-20T12:00:00Z',
};

const pending = {
  id: 'rx-wait',
  customerPhone: '+919800000000',
  fileName: 'pending-rx.pdf',
  contentType: 'application/pdf',
  status: 'pending' as const,
  createdAt: '2026-11-21T10:00:00Z',
  reviewedAt: null,
};

function renderCard(
  list: jest.Mock,
  props: Partial<CartPrescriptionCardProps> = {},
  signedIn = true,
) {
  jest.mocked(createPrescriptionApi).mockReturnValue({ list } as never);
  const onUpload = props.onUpload ?? jest.fn();
  const onSelect = props.onSelect ?? jest.fn();
  return {
    onUpload,
    onSelect,
    ...renderWithStore(
      <NavigationContainer>
        <CartPrescriptionCard
          rxCount={2}
          attachedUploadId={props.attachedUploadId ?? null}
          statuses={props.statuses ?? ['NOT_UPLOADED']}
          busy={props.busy ?? false}
          onUpload={onUpload}
          onSelect={onSelect}
        />
      </NavigationContainer>,
      { preloadedState: signedIn ? signedInState() : signedOutState() },
    ),
  };
}

describe('CartPrescriptionCard', () => {
  it('opens a method dialog and uploads from it', () => {
    const list = jest.fn(async () => [approved]);
    const { onUpload, ...view } = renderCard(list);
    expect(view.queryByText(cartRxMethodTitle)).toBeNull();
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    expect(view.getByText(cartRxMethodTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartUploadRx));
    expect(onUpload).toHaveBeenCalled();
    expect(list).not.toHaveBeenCalled();
  });

  it('lists verified prescriptions in the dialog and attaches one', async () => {
    const list = jest.fn(async () => [approved, pending]);
    const { onSelect, ...view } = renderCard(list);
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartSelectRx));
    expect(await view.findByLabelText('verified-rx.pdf')).toBeTruthy();
    expect(view.queryByText('pending-rx.pdf')).toBeNull();
    fireEvent.press(view.getByLabelText('verified-rx.pdf'));
    expect(onSelect).toHaveBeenCalledWith('rx-ok');
  });

  it('marks an attached verified prescription and supports back and dismiss', async () => {
    const list = jest.fn(async () => [approved]);
    const view = renderCard(list, {
      attachedUploadId: 'rx-ok',
      statuses: ['VERIFIED'],
    });
    expect(view.getByText(cartRxAttached)).toBeTruthy();
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartSelectRx));
    expect(await view.findByText(cartRxAttached)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    expect(view.getByText(cartRxMethodTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Dismiss dialog'));
    expect(view.queryByText(cartRxMethodTitle)).toBeNull();
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent(view.UNSAFE_getByType(Modal), 'requestClose');
    expect(view.queryByText(cartRxMethodTitle)).toBeNull();
  });

  it('shows under-review copy when the attached upload is pending', () => {
    const list = jest.fn(async () => [approved]);
    const view = renderCard(list, {
      attachedUploadId: 'rx-wait',
      statuses: ['PENDING_VERIFICATION'],
    });
    expect(view.getByText(cartRxPendingBody)).toBeTruthy();
  });

  it('shows empty copy when nothing is verified', async () => {
    const list = jest.fn(async () => [pending]);
    const view = renderCard(list);
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartSelectRx));
    expect(await view.findByText(cartSelectRxEmpty)).toBeTruthy();
  });

  it('skips the list when signed out', async () => {
    const list = jest.fn(async () => [approved]);
    const view = renderCard(list, {}, false);
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartSelectRx));
    expect(await view.findByText(cartSelectRxEmpty)).toBeTruthy();
    expect(list).not.toHaveBeenCalled();
  });

  it('retries after a failed load', async () => {
    const list = jest
      .fn()
      .mockRejectedValueOnce(new ApiError(500, 'down', 'down'))
      .mockResolvedValueOnce([approved]);
    const view = renderCard(list);
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartSelectRx));
    expect(await view.findByText('down')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByLabelText('verified-rx.pdf')).toBeTruthy();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });

  it('falls back when the failure has no detail', async () => {
    const list = jest.fn(async () => {
      throw new Error('boom');
    });
    const view = renderCard(list);
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    fireEvent.press(view.getByLabelText(cartSelectRx));
    expect(await view.findByText(cartSelectRxFailed)).toBeTruthy();
  });

  it('stays closed while busy', () => {
    const list = jest.fn(async () => [approved]);
    const view = renderCard(list, { busy: true });
    fireEvent.press(view.getByLabelText(cartUploadRxPrompt));
    expect(view.queryByText(cartRxMethodTitle)).toBeNull();
  });
});
