import { AppState } from 'react-native';

import { offerWakeGeneration, publishOfferWake, resetOfferWake, watchRideOffers } from './wake';

describe('watchRideOffers', () => {
  afterEach(() => {
    resetOfferWake();
  });

  it('polls for a wake that is already waiting, a later wake, and a return to the app', () => {
    publishOfferWake();
    const poll = jest.fn();
    let listener: ((state: string) => void) | undefined;
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, next) => {
      listener = next as (state: string) => void;
      return { remove } as ReturnType<typeof AppState.addEventListener>;
    });
    const stop = watchRideOffers(poll);
    expect(poll).toHaveBeenCalledTimes(1);
    expect(offerWakeGeneration()).toBe(1);
    publishOfferWake();
    expect(poll).toHaveBeenCalledTimes(2);
    listener?.('background');
    listener?.('active');
    expect(poll).toHaveBeenCalledTimes(3);
    stop();
    expect(remove).toHaveBeenCalled();
    publishOfferWake();
    expect(poll).toHaveBeenCalledTimes(3);
    jest.mocked(AppState.addEventListener).mockRestore();
  });

  it('does not poll on mount when nothing is waiting', () => {
    const poll = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(() => {
      return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
    });
    const stop = watchRideOffers(poll);
    expect(poll).not.toHaveBeenCalled();
    stop();
    jest.mocked(AppState.addEventListener).mockRestore();
  });
});
