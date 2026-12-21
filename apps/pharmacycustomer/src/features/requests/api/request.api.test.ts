import { createRequestApi } from './request.api';

const detail = {
  id: 'rq',
  accountId: 'acct',
  customerPhone: '+919800000000',
  name: 'Thyronorm',
  details: null,
  qty: 1,
  prescription: 'unsure',
  prescriptionUploadId: null,
  timing: 'asap',
  neededAt: null,
  addressId: 'addr',
  addressLine: 'Home',
  phone: '+919845012345',
  note: null,
  status: 'pending',
  rejectionReason: null,
  createdAt: '2026-11-28T10:00:00Z',
  reviewedAt: null,
};

describe('medicine request api', () => {
  it('lists, reads, creates, cancels, and adds a completed request to the cart', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/cart')) {
        return {
          status: 200,
          ok: true,
          text: async () => JSON.stringify({ lines: [] }),
        } as Response;
      }
      if (url.endsWith('/medicine-requests') && (init?.method ?? 'GET') === 'GET') {
        return {
          status: 200,
          ok: true,
          text: async () => JSON.stringify({ requests: [detail] }),
        } as Response;
      }
      return { status: 200, ok: true, text: async () => JSON.stringify(detail) } as Response;
    }) as jest.MockedFunction<typeof fetch>;
    const api = createRequestApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.list('access')).resolves.toHaveLength(1);
    await expect(api.read('access', 'rq')).resolves.toMatchObject({ id: 'rq' });
    await expect(api.read('access', 'missing')).rejects.toThrow('Request could not be read');
    await expect(api.create('access', { name: 'Thyronorm' })).resolves.toMatchObject({
      status: 'pending',
    });
    await expect(api.cancel('access', 'rq')).resolves.toMatchObject({ id: 'rq' });
    await expect(api.addToCart('access', 'rq')).resolves.toBeUndefined();
    const cartCall = fetchImpl.mock.calls.find(([input]) => String(input).endsWith('/cart'));
    expect(cartCall?.[1]?.method).toBe('POST');
    const broken = createRequestApi(
      'http://127.0.0.1:8080',
      jest.fn(async () => ({
        status: 200,
        ok: true,
        text: async () => JSON.stringify({}),
      })) as unknown as typeof fetch,
    );
    await expect(broken.read('access', 'rq')).rejects.toThrow('Request could not be read');
  });
});
