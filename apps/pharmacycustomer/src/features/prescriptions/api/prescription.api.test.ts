import { createPrescriptionApi } from './prescription.api';

const detail = {
  id: 'up',
  accountId: 'acct',
  customerPhone: '+919800000000',
  fileName: 'rx.pdf',
  contentType: 'application/pdf',
  status: 'pending',
  createdAt: '2026-11-28T10:00:00Z',
  reviewedAt: null,
  rejectionReason: null,
  lines: [],
};

function json(body: unknown, status = 200): Response {
  return { status, ok: status < 400, text: async () => JSON.stringify(body) } as Response;
}

describe('prescription api', () => {
  it('lists, reads, uploads, downloads, and adds to the cart', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if ((init?.method ?? 'GET') === 'POST' && url.endsWith('/prescription-uploads'))
        return json(detail);
      if (url.includes('/file')) {
        return {
          status: 200,
          ok: true,
          headers: { get: () => 'application/pdf' },
          arrayBuffer: async () => new Uint8Array([1]).buffer,
          text: async () => '',
        } as unknown as Response;
      }
      if (url.endsWith('/cart')) return json({ lines: [] });
      if (url.endsWith('/prescription-uploads')) return json({ uploads: [detail] });
      return json(detail);
    }) as jest.MockedFunction<typeof fetch>;
    const api = createPrescriptionApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.list('access')).resolves.toHaveLength(1);
    await expect(api.read('access', 'up')).resolves.toMatchObject({ id: 'up' });
    await expect(
      api.upload('access', { uri: 'file://rx', name: 'rx.pdf', type: 'application/pdf', size: 4 }),
    ).resolves.toMatchObject({ id: 'up' });
    await expect(
      api.upload('access', [
        { uri: 'file://rx', name: 'rx.pdf', type: 'application/pdf', size: 4 },
        { uri: 'file://p.jpg', name: 'p.jpg', type: 'image/jpeg', size: 4 },
      ]),
    ).resolves.toMatchObject({ id: 'up' });
    await expect(
      api.upload(
        'access',
        { uri: 'file://rx', name: 'You - rx.pdf', type: 'application/pdf', size: 4 },
        'self',
      ),
    ).resolves.toMatchObject({ id: 'up' });
    await expect(api.file('access', 'up')).resolves.toMatchObject({
      contentType: 'application/pdf',
    });
    await expect(api.file('access', 'up', 1)).resolves.toMatchObject({
      contentType: 'application/pdf',
    });
    await expect(api.addToCart('access', 'up')).resolves.toBeUndefined();
  });
});
