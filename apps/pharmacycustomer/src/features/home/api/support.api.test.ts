import { createSupportApi } from './support.api';

const item = {
  id: 'case-1',
  ticketNumber: 'TKT-1',
  subject: 'Late order',
  category: 'Orders',
  status: 'open',
  assigneeName: 'Nia',
  createdAt: '2026-12-06T10:00:00.000Z',
  resolvedAt: null,
  messages: [],
};

function ok(body: unknown) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe('createSupportApi', () => {
  it('lists, reads, opens, sends, and resolves', async () => {
    const calls: string[] = [];
    const fetchImpl = jest.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${String(_url)}`);
      if (String(_url).endsWith('/messages')) {
        return ok({
          id: 'm1',
          authorId: 'account-1',
          authorName: 'Priya',
          body: 'Hello',
          imageUrl: '/api/v1/support/messages/m1/image',
          createdAt: '2026-12-06T10:01:00.000Z',
        });
      }
      if (String(_url).includes('page=1'))
        return ok({ cases: [item], page: 1, size: 25, total: 1 });
      return ok(item);
    });
    const api = createSupportApi('http://127.0.0.1:8080', fetchImpl as unknown as typeof fetch);
    expect((await api.list('token')).total).toBe(1);
    expect((await api.read('token', 'case-1')).subject).toBe('Late order');
    expect((await api.create('token', { kind: 'chat', subject: 'Late order' })).id).toBe('case-1');
    expect((await api.send('token', 'case-1', 'Hello')).imageUrl).toBe(
      'http://127.0.0.1:8080/api/v1/support/messages/m1/image',
    );
    const rooted = createSupportApi('http://127.0.0.1:8080/', fetchImpl as unknown as typeof fetch);
    expect((await rooted.send('token', 'case-1', 'Hello')).imageUrl).toBe(
      'http://127.0.0.1:8080/api/v1/support/messages/m1/image',
    );
    expect((await api.resolve('token', 'case-1')).status).toBe('open');
    expect(calls.some((call) => call.startsWith('POST'))).toBe(true);
  });

  it('sends a photo as multipart', async () => {
    const fetchImpl = jest.fn(async () =>
      ok({
        id: 'm1',
        authorId: 'account-1',
        authorName: 'Priya',
        body: '',
        imageUrl: 'data:image/jpeg;base64,aa',
        createdAt: '2026-12-06T10:01:00.000Z',
      }),
    );
    const api = createSupportApi('http://127.0.0.1:8080', fetchImpl as unknown as typeof fetch);
    const sent = await api.send('token', 'case-1', '', {
      uri: 'file://photo.jpg',
      name: 'photo.jpg',
      type: 'image/jpeg',
    });
    expect(sent.imageUrl).toBe('data:image/jpeg;base64,aa');
    const init = (fetchImpl.mock.calls as unknown as [string, RequestInit][])[0]?.[1];
    expect(init?.body).toBeInstanceOf(FormData);
    expect(init?.method).toBe('POST');
  });
});
