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
    const fetchImpl = jest.fn(async () => json(200, profile)) as unknown as jest.MockedFunction<
      typeof fetch
    >;
    const api = createProfileApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.read('token')).resolves.toMatchObject({
      verificationStatus: 'incomplete',
      photoCount: 0,
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('http://127.0.0.1:8080/api/v1/rider/profile');
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('GET');

    await api.save('token', {
      partnerType: 'DELIVERY_PARTNER',
      name: 'Imran Pasha',
      email: 'imran@medmate.in',
      policeConsent: false,
      payoutAccepted: true,
      aadhaarDocument: { uri: 'file://aadhaar.jpg', name: 'aadhaar.jpg', type: 'image/jpeg' },
      drivingLicenceDocument: { uri: 'file://dl.jpg', name: 'dl.jpg', type: 'image/jpeg' },
      rcDocument: { uri: 'file://rc.jpg', name: 'rc.jpg', type: 'image/jpeg' },
      insuranceDocument: { uri: 'file://insurance.jpg', name: 'insurance.jpg', type: 'image/jpeg' },
      photos: [
        {
          file: { uri: 'file://one.jpg', name: 'one.jpg', type: 'image/jpeg' },
          latitude: 12.9,
          longitude: 77.5,
        },
        {
          file: { uri: 'file://two.jpg', name: 'two.jpg', type: 'image/jpeg' },
          latitude: 12.91,
          longitude: 77.51,
        },
      ],
    });
    const saved = fetchImpl.mock.calls[1]?.[1];
    expect(saved?.method).toBe('PUT');
    const body = saved?.body as FormData;
    expect(body.get('partnerType')).toBe('DELIVERY_PARTNER');
    expect(body.get('name')).toBe('Imran Pasha');
    expect(body.get('email')).toBe('imran@medmate.in');
    expect(body.get('drivingLicenceDocument')).toBeTruthy();
    expect(body.get('registrationCertificateDocument')).toBeTruthy();
    expect(body.get('insuranceDocument')).toBeTruthy();
    expect(body.get('policeConsent')).toBe('false');
    expect(body.get('payoutAccepted')).toBe('true');
    expect(body.get('aadhaarDocument')).toBeTruthy();
    expect(body.getAll('photoLatitudes')).toEqual(['12.9', '12.91']);
    expect(body.getAll('photoLongitudes')).toEqual(['77.5', '77.51']);

    await api.save('token', { name: 'Asha' });
    expect((fetchImpl.mock.calls[2]?.[1]?.body as FormData).get('partnerType')).toBeNull();
    await api.save('token', {
      panDocument: { uri: 'file://pan.png', name: 'pan.png', type: 'image/png' },
      photos: [
        {
          file: { uri: 'file://one.jpg', name: 'one.jpg', type: 'image/jpeg' },
          latitude: 12,
          longitude: 77,
        },
      ],
    });
    const again = fetchImpl.mock.calls[3]?.[1]?.body as FormData;
    expect(again.get('panDocument')).toBeTruthy();
    expect(again.get('photoLatitudes')).toBe('12');
  });

  it('surfaces a refused read', async () => {
    const fetchImpl = jest.fn(async () =>
      json(400, { title: 'Bad request', detail: 'Name is required' }),
    );
    const api = createProfileApi('http://127.0.0.1:8080', fetchImpl as unknown as typeof fetch);
    await expect(api.read('token')).rejects.toMatchObject({ detail: 'Name is required' });
  });
});
