import * as TaskManager from 'expo-task-manager';

import { ApiError } from '../api/problem';
import { currentRideOffer, resetRideOffers } from '../ride-offer/state';
import type { RideOfferPoll } from '../ride-offer/api';
import {
  dutyTaskName,
  refreshDuty,
  rememberDutyToken,
  resetDutyTask,
  runDutyTask,
  setDutyStop,
  subscribeDutyOffline,
  useDutyApis,
  type DutyFix,
} from './task';

jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
}));

const fix: DutyFix = { coords: { latitude: 12.9, longitude: 77.6, accuracy: 8 } };
const taskInfo = { eventId: '1', taskName: dutyTaskName };

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('duty task', () => {
  const fetchImpl = global.fetch;

  afterEach(() => {
    resetDutyTask();
    resetRideOffers();
    global.fetch = fetchImpl;
  });

  it('registers the background task', async () => {
    const defineTask = jest.mocked(TaskManager.defineTask);
    const executor = defineTask.mock.calls[0]?.[1];
    expect(defineTask).toHaveBeenCalledWith(dutyTaskName, expect.any(Function));
    await executor?.({
      data: null,
      error: { code: '1', message: 'unavailable' },
      executionInfo: taskInfo,
    });
  });

  it('ignores a wake when the rider is not on duty', async () => {
    const post = jest.fn(async () => 10);
    useDutyApis(clients(post));
    rememberDutyToken(null);
    await refreshDuty([fix]);
    expect(post).not.toHaveBeenCalled();
  });

  it('posts a fix, polls, and waits out the server intervals', async () => {
    const post = jest.fn(async () => 10);
    const poll = jest.fn(async () => ({ pollAfterSeconds: 10, offer: null }));
    const onOffer = jest.fn();
    let now = 0;
    useDutyApis({ ...clients(post, poll), now: () => now, onOffer });
    rememberDutyToken('token');
    await refreshDuty([{ coords: { latitude: 999, longitude: 0 } }]);
    expect(post).not.toHaveBeenCalled();
    expect(poll).toHaveBeenCalledTimes(1);
    await refreshDuty([fix]);
    expect(post).toHaveBeenCalledWith('token', { latitude: 12.9, longitude: 77.6, accuracy: 8 });
    expect(poll).toHaveBeenCalledTimes(1);
    expect(onOffer).toHaveBeenCalledWith(null);
    now = 5_000;
    await refreshDuty([]);
    await refreshDuty([fix]);
    expect(post).toHaveBeenCalledTimes(1);
    expect(poll).toHaveBeenCalledTimes(1);
    now = 10_000;
    await refreshDuty([fix]);
    expect(post).toHaveBeenCalledTimes(2);
    expect(poll).toHaveBeenCalledTimes(2);
  });

  it('keeps the same pace when the token does not change and stretches a short interval', async () => {
    const posted: number[] = [];
    let seconds = Number.NaN;
    let now = 0;
    useDutyApis({
      ...clients(async () => {
        posted.push(seconds);
        return seconds;
      }),
      now: () => now,
    });
    rememberDutyToken('token');
    await refreshDuty([fix]);
    rememberDutyToken('token');
    await refreshDuty([fix]);
    expect(posted).toEqual([Number.NaN]);
    now = 10_000;
    seconds = 0;
    await refreshDuty([fix]);
    expect(posted).toEqual([Number.NaN, 0]);
  });

  it('stops duty when the server rejects the fix', async () => {
    const offline = jest.fn();
    const poll = jest.fn(async () => ({ pollAfterSeconds: 10, offer: null }));
    useDutyApis({
      ...clients(async () => {
        throw new ApiError(409, 'Conflict', 'Go online before sending a location');
      }, poll),
      onOffline: offline,
    });
    rememberDutyToken('token');
    await refreshDuty([fix]);
    expect(offline).toHaveBeenCalledTimes(1);
    expect(poll).not.toHaveBeenCalled();
  });

  it('retries after a failed ping or poll and stops if duty ended during the call', async () => {
    const onOffer = jest.fn();
    let mode: 'fail' | 'swap' | 'drop' | 'ok' = 'fail';
    let now = 0;
    const poll = jest.fn<Promise<RideOfferPoll>, []>(async () => ({
      pollAfterSeconds: 10,
      offer: null,
    }));
    useDutyApis({
      now: () => now,
      post: async () => {
        if (mode === 'swap') {
          rememberDutyToken('other');
          return 10;
        }
        if (mode === 'drop') {
          rememberDutyToken(null);
          throw new Error('down');
        }
        if (mode === 'fail') throw new Error('down');
        return 10;
      },
      poll,
      onOffer,
      onOffline: () => undefined,
    });
    rememberDutyToken('token');
    await refreshDuty([fix]);
    expect(poll).toHaveBeenCalledTimes(1);
    now = 10_000;
    mode = 'swap';
    await refreshDuty([fix]);
    expect(poll).toHaveBeenCalledTimes(1);
    mode = 'drop';
    await refreshDuty([fix]);
    expect(poll).toHaveBeenCalledTimes(1);

    rememberDutyToken('token');
    mode = 'ok';
    poll.mockImplementation(async () => {
      rememberDutyToken(null);
      throw new Error('down');
    });
    onOffer.mockClear();
    await refreshDuty([fix]);
    expect(onOffer).not.toHaveBeenCalled();

    rememberDutyToken('again');
    mode = 'ok';
    poll.mockImplementation(async () => {
      rememberDutyToken(null);
      return {
        pollAfterSeconds: 10,
        offer: {
          orderId: '1',
          earnRupees: 0,
          distanceMeters: 1,
          durationSeconds: 1,
          tripMeters: 0,
          tripDurationSeconds: 0,
          pickupCount: 1,
          pharmacyName: '',
          pharmacyArea: '',
          dropArea: '',
          requiresPrescription: false,
          expiresAt: 'soon',
          pharmacyLatitude: null,
          pharmacyLongitude: null,
          dropLatitude: null,
          dropLongitude: null,
          cashOnDelivery: false,
        },
      };
    });
    await refreshDuty([fix]);
    expect(onOffer).not.toHaveBeenCalled();
  });

  it('waits after a failed offer check', async () => {
    let now = 0;
    const poll = jest.fn(async () => {
      throw new Error('down');
    });
    useDutyApis({ ...clients(async () => 10, poll), now: () => now });
    rememberDutyToken('token');
    await refreshDuty([]);
    now = 5_000;
    await refreshDuty([]);
    expect(poll).toHaveBeenCalledTimes(1);
  });

  it('stops checking offers when duty ends before the poll', async () => {
    const poll = jest.fn(async () => ({ pollAfterSeconds: 10, offer: null }));
    useDutyApis({
      ...clients(async () => 10, poll),
      now: () => {
        rememberDutyToken(null);
        return 0;
      },
    });
    rememberDutyToken('token');
    await refreshDuty([]);
    expect(poll).not.toHaveBeenCalled();
  });

  it('reads location samples and tells listeners when the server ends duty', async () => {
    rememberDutyToken('token');
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('ride-offer')) {
        return json(200, {
          pollAfterSeconds: 4,
          offer: {
            orderId: 'order-1',
            earnRupees: 20,
            distanceMeters: 80,
            durationSeconds: 60,
            tripMeters: 800,
            tripDurationSeconds: 60,
            pickupCount: 1,
            pharmacyName: 'CityCare Chemists',
            pharmacyArea: '',
            dropArea: 'HSR',
            requiresPrescription: false,
            expiresAt: 'soon',
            pharmacyLatitude: 12.97,
            pharmacyLongitude: 77.62,
            dropLatitude: 28.4595,
            dropLongitude: 77.0266,
            cashOnDelivery: true,
          },
        });
      }
      return json(200, { nextPingSeconds: 12 });
    }) as typeof fetch;
    await runDutyTask({
      data: {
        locations: [
          null,
          { coords: 'pin' },
          { coords: { latitude: 'south', longitude: 77, accuracy: 'near', speed: 'fast' } },
          { coords: { latitude: 12.9, longitude: 77.6, accuracy: 5, speed: 1, heading: 20 } },
        ],
      },
      error: null,
      executionInfo: taskInfo,
    });
    expect(currentRideOffer()?.orderId).toBe('order-1');

    resetDutyTask();
    const heard = jest.fn();
    const stop = subscribeDutyOffline(heard);
    rememberDutyToken('token');
    global.fetch = jest.fn(async () =>
      json(409, { title: 'Conflict', detail: 'Go online before sending a location' }),
    ) as typeof fetch;
    await refreshDuty([fix]);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    setDutyStop(async () => {
      throw new Error('stop');
    });
    rememberDutyToken('token');
    await refreshDuty([fix]);
    expect(heard).toHaveBeenCalledTimes(1);
    await runDutyTask({
      data: null,
      error: null,
      executionInfo: taskInfo,
    });
    await runDutyTask({
      data: { locations: 'none' },
      error: null,
      executionInfo: taskInfo,
    });
  });
});

function clients(
  post: (token: string, body: unknown) => Promise<number>,
  poll: () => Promise<RideOfferPoll> = async () => ({
    pollAfterSeconds: 10,
    offer: null,
  }),
) {
  return {
    now: () => 0,
    post,
    poll,
    onOffer: () => undefined,
    onOffline: () => undefined,
  };
}
