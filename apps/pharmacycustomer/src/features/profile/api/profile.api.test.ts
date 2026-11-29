import { createProfileApi } from './profile.api';

const privacy = {
  permissions: {
    location: false,
    notifications: true,
    camera: false,
  },
  consents: { health: true, usage: false, offers: false, payments: false },
};

const profile = {
  displayName: 'Asha',
  email: null,
  birthday: null,
  gender: null,
  bloodGroup: null,
  allergies: [],
  allergyNote: null,
  emergencyName: null,
  emergencyPhone: null,
};

function json(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (body === null ? '' : JSON.stringify(body)),
  } as Response;
}

describe('createProfileApi', () => {
  it('reads, saves, deletes, and registers interest', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/delete')) return json(200, null);
      if (url.endsWith('/partner-interest')) return json(200, { id: 'interest-1' });
      if (url.endsWith('/privacy')) return json(200, privacy);
      if (init?.method === 'PUT') return json(200, profile);
      return json(200, profile);
    }) as jest.MockedFunction<typeof fetch>;
    const api = createProfileApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.read('token')).resolves.toEqual(profile);
    await expect(api.save('token', profile)).resolves.toEqual(profile);
    await expect(api.remove('token')).resolves.toBeUndefined();
    await expect(api.readPrivacy('token')).resolves.toEqual(privacy);
    await expect(api.savePrivacy('token', privacy)).resolves.toEqual(privacy);
    await expect(
      api.registerInterest('token', {
        pharmacyName: 'Sri Sai',
        area: 'Jayanagar',
        phone: '9845012345',
      }),
    ).resolves.toBe('interest-1');
    const remove = fetchImpl.mock.calls.find((call) => String(call[0]).endsWith('/delete'));
    expect(remove?.[1]?.body).toBe('{}');
  });

  it('rejects a profile the server did not return', async () => {
    const fetchImpl = jest.fn(async (_input: RequestInfo | URL) =>
      json(200, { id: '' }),
    ) as jest.MockedFunction<typeof fetch>;
    const api = createProfileApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.read('token')).rejects.toThrow('Profile could not be read');
    await expect(
      api.registerInterest('token', {
        pharmacyName: 'Sri Sai',
        area: 'Jayanagar',
        phone: '9845012345',
      }),
    ).rejects.toThrow('Profile could not be read');
  });
});
