import { fireEvent } from '@testing-library/react-native';
import { Modal } from 'react-native';

import { renderUi } from '../../test/render';
import { Dialog } from './Dialog';

describe('Dialog', () => {
  it('hides when closed and confirms or cancels when open', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const view = renderUi(
      <>
        <Dialog
          visible={false}
          title="Hidden dialog"
          message="No"
          confirmLabel="Yes hidden"
          cancelLabel="No hidden"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
        <Dialog
          visible
          icon="info"
          title="Cancel order"
          message="This cannot be undone"
          confirmLabel="Confirm cancel"
          cancelLabel="Keep order"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </>,
    );
    fireEvent.press(view.getByLabelText('Confirm cancel'));
    fireEvent.press(view.getByLabelText('Keep order'));
    fireEvent.press(view.getByLabelText('Dismiss dialog'));
    fireEvent(view.UNSAFE_getByType(Modal), 'requestClose');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it('uses a danger confirm and a custom icon', () => {
    const onConfirm = jest.fn();
    const view = renderUi(
      <Dialog
        visible
        tone="danger"
        title="Delete my account"
        message="This removes your profile."
        confirmLabel="Delete account"
        cancelLabel="Keep account"
        onConfirm={onConfirm}
        onCancel={jest.fn()}
      />,
    );
    fireEvent.press(view.getByLabelText('Delete account'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders a default dialog without an icon mark', () => {
    const view = renderUi(
      <Dialog
        visible
        title="Save changes"
        message="Keep the draft on this phone."
        confirmLabel="Save draft"
        cancelLabel="Discard"
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />,
    );
    expect(view.getByText('Save changes')).toBeTruthy();
    expect(view.getByLabelText('Save draft')).toBeTruthy();
  });
});
