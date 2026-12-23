import { fireEvent, render } from '@testing-library/react-native';
import { ScrollView } from 'react-native';

import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  it('asks for an Indian mobile, then enables the code button', () => {
    const onChangePhone = jest.fn();
    const onSubmit = jest.fn();
    const view = render(
      <LoginForm
        phone=""
        error={null}
        busy={false}
        onChangePhone={onChangePhone}
        onSubmit={onSubmit}
      />,
    );
    expect(view.queryByText("We'll send a 6-digit code to +91 .")).toBeNull();
    fireEvent.press(view.getByLabelText('Get code'));
    expect(onSubmit).not.toHaveBeenCalled();

    view.rerender(
      <LoginForm
        phone="5876543210"
        error={null}
        busy={false}
        onChangePhone={onChangePhone}
        onSubmit={onSubmit}
      />,
    );
    expect(view.getByText('Enter an Indian mobile number')).toBeTruthy();

    view.rerender(
      <LoginForm
        phone="9876543210"
        error="OTP could not be sent"
        busy={false}
        onChangePhone={onChangePhone}
        onSubmit={onSubmit}
      />,
    );
    expect(view.getByText('OTP could not be sent')).toBeTruthy();
    expect(view.getByText("We'll send a 6-digit code to +91 98765 43210.")).toBeTruthy();

    view.rerender(
      <LoginForm
        phone="9876543210"
        error={null}
        busy={false}
        onChangePhone={onChangePhone}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.changeText(view.getByLabelText('Mobile number'), '9876543210');
    expect(onChangePhone).toHaveBeenCalledWith('9876543210');
    fireEvent.press(view.getByLabelText('Get code'));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    view.rerender(
      <LoginForm
        phone="9876543210"
        error={null}
        busy
        onChangePhone={onChangePhone}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.press(view.getByLabelText('Get code'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('scrolls to the number when the keyboard takes space, and keeps the button outside the scroll', () => {
    const view = render(
      <LoginForm
        phone="9876543210"
        error={null}
        busy={false}
        onChangePhone={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );
    const scroll = view.UNSAFE_getByType(ScrollView);
    const scrollToEnd = jest.mocked((scroll.instance as ScrollView).scrollToEnd);
    scrollToEnd.mockClear();
    const resize = (height: number) =>
      fireEvent(scroll, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 360, height } } });
    resize(700);
    fireEvent(scroll, 'contentSizeChange', 360, 720);
    expect(scrollToEnd).not.toHaveBeenCalled();
    resize(440);
    fireEvent(scroll, 'contentSizeChange', 360, 740);
    expect(scrollToEnd).toHaveBeenCalledTimes(2);
    resize(700);
    expect(scrollToEnd).toHaveBeenCalledTimes(2);
    expect(scroll.findAllByProps({ accessibilityLabel: 'Get code' })).toHaveLength(0);
  });
});
