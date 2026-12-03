import { createProfileApi } from './profile.api';

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

const profile = { verificationStatus: 'incomplete', photos: [] };

describe('createProfileApi', () => {
  it('reads and saves a rider profile', async () => {
    const fetchImpl = jest.fn(async () => json(200, profile)) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createProfileApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.read('token')).resolves.toMatchObject({ verificationStatus: 'incomplete', photoCount: 0 });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('http://127.0.0.1:8080/api/v1/rider/profile');
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('GET');

    await api.save('token', {
      name: 'Imran Pasha',
      policeConsent: false,
      payoutAccepted: true,
      selfie: { uri: 'file://selfie.jpg', name: 'selfie.jpg', type: 'image/jpeg' },
    });
    const saved = fetchImpl.mock.calls[1]?.[1];
    expect(saved?.method).toBe('PUT');
    const body = saved?.body as FormData;
    expect(body.get('name')).toBe('Imran Pasha');
    expect(body.get('policeConsent')).toBe('false');
    expect(body.get('payoutAccepted')).toBe('true');
    expect(body.get('photoLatitudes')).toBe('0');
    expect(body.get('photoLongitudes')).toBe('0');

    await api.save('token', { name: 'Asha' });
    await api.save('token', {
      selfie: { uri: 'file://selfie.jpg', name: 'selfie.jpg', type: 'image/jpeg' },
      latitude: 12,
      longitude: 77,
    });
    expect((fetchImpl.mock.calls[3]?.[1]?.body as FormData).get('photoLatitudes')).toBe('12');
  });

  it('surfaces a refused read', async () => {
    const fetchImpl = jest.fn(async () => json(400, { title: 'Bad request', detail: 'Name is required' }));
    const api = createProfileApi('http://127.0.0.1:8080', fetchImpl as unknown as typeof fetch);
    await expect(api.read('token')).rejects.toMatchObject({ detail: 'Name is required' });
  });
});
