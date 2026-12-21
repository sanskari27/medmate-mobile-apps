import { createSupportApi } from './support.api';

const item = {
  id: 'case-1',
  ticketNumber: 'TKT-1',
  subject: 'Route',
  category: 'Safety',
  status: 'waiting',
  assigneeName: null,
  createdAt: '2026-12-06T10:00:00.000Z',
  resolvedAt: null,
};

function ok(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe('createSupportApi', () => {
  it('lists, reads, opens, sends, and resolves', async () => {
    const fetchImpl = jest.fn(async (url: RequestInfo | URL, _init?: RequestInit) => {
      if (String(url).endsWith('/messages')) {
        return ok({
          id: 'm1',
          authorId: 'rider',
          authorName: 'Imran',
          body: 'Hello',
          imageUrl: '/api/v1/support/messages/m1/image',
          createdAt: '2026-12-06T10:01:00.000Z',
        });
      }
      if (String(url).includes('page=1')) return ok({ cases: [item], page: 1, size: 25, total: 1 });
      return ok({ ...item, messages: [] });
    });
    const api = createSupportApi('http://127.0.0.1:8080/', fetchImpl);
    expect((await api.list('token')).cases[0].subject).toBe('Route');
    expect((await api.read('token', 'case-1')).messages).toEqual([]);
    expect(
      (
        await api.create('token', {
          kind: 'ticket',
          subject: 'Route',
          category: 'Safety',
          details: '',
        })
      ).id,
    ).toBe('case-1');
    expect((await api.send('token', 'case-1', 'Hello')).imageUrl).toBe(
      'http://127.0.0.1:8080/api/v1/support/messages/m1/image',
    );
    const plain = createSupportApi('http://127.0.0.1:8080', fetchImpl);
    expect((await plain.send('token', 'case-1', 'Hello')).imageUrl).toBe(
      'http://127.0.0.1:8080/api/v1/support/messages/m1/image',
    );
    expect((await api.resolve('token', 'case-1')).ticketNumber).toBe('TKT-1');
  });

  it('sends a photo as multipart', async () => {
    const fetchImpl = jest.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
      ok({
        id: 'm1',
        authorId: 'rider',
        authorName: 'Imran',
        body: '',
        imageUrl: 'data:image/jpeg;base64,aa',
        createdAt: '2026-12-06T10:01:00.000Z',
      }),
    );
    const api = createSupportApi('http://127.0.0.1:8080/', fetchImpl);
    const sent = await api.send('token', 'case-1', '', {
      uri: 'file://lane.jpg',
      name: 'lane.jpg',
      type: 'image/jpeg',
    });
    expect(sent.imageUrl).toBe('data:image/jpeg;base64,aa');
    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init?.body).toBeInstanceOf(FormData);
    expect(init?.method).toBe('POST');
  });
});
