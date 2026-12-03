import { Linking, type EmitterSubscription } from 'react-native';

import { listenPaymentReturn } from './deep-link';

describe('listenPaymentReturn', () => {
  it('invokes onReturn for a matching payment return URL', () => {
    const handlers: Array<(event: { url: string }) => void> = [];
    const remove = jest.fn();
    jest.spyOn(Linking, 'addEventListener').mockImplementation((_type, listener) => {
      handlers.push(listener);
      return { remove } as unknown as EmitterSubscription;
    });
    const onReturn = jest.fn();
    const stop = listenPaymentReturn('ord-1', 'cf-1', onReturn);
    handlers[0]!({ url: 'medmate-pharmacycustomer://payment/return?order_id=ord-1' });
    expect(onReturn).toHaveBeenCalled();
    handlers[0]!({ url: 'medmate-pharmacycustomer://payment/return?order_id=other' });
    expect(onReturn).toHaveBeenCalledTimes(1);
    stop();
    expect(remove).toHaveBeenCalled();
  });
});
