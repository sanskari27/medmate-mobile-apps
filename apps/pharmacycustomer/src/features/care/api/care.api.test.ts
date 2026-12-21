import { catalogBrowsePath, catalogPath, createCareApi, dosagePath } from './care.api';

function json(body: unknown): Response {
  return { status: 200, ok: true, text: async () => JSON.stringify(body) } as Response;
}

const member = {
  id: 'm',
  displayName: 'Amma',
  relation: 'mother',
  ageYears: 62,
  birthday: null,
  conditions: [],
  allergies: [],
  mobile: null,
  consent: true,
  medicineCount: 0,
  dosesTakenToday: 0,
  dosesToday: 0,
};

const medicine = {
  id: 'med',
  memberId: 'm',
  productId: null,
  name: 'Telma',
  doseAmount: 1,
  doseUnit: 'tablet',
  food: 'after',
  weekdays: '1111111',
  startsOn: '2026-11-30',
  endsOn: null,
  stockUnits: 4,
  unitsPerDose: 1,
  reminders: true,
  note: null,
  times: ['08:00'],
  supplyDays: 4,
};

const board = {
  date: '2026-11-30',
  today: '2026-11-30',
  memberId: null,
  people: [],
  progress: { taken: 0, total: 0, percent: 0, next: null },
  week: [],
  lowStock: null,
  groups: [],
  medicines: [],
  prescriptionId: null,
};

describe('createCareApi', () => {
  it('builds the dosage query and calls each care route', async () => {
    expect(dosagePath(null, null)).toBe('/api/v1/customer/dosage');
    expect(dosagePath('m', null)).toBe('/api/v1/customer/dosage?memberId=m');
    expect(dosagePath(null, '2026-11-30')).toBe('/api/v1/customer/dosage?date=2026-11-30');
    expect(dosagePath('m', '2026-11-30')).toBe(
      '/api/v1/customer/dosage?memberId=m&date=2026-11-30',
    );
    expect(catalogPath('Fever & pain')).toBe('/api/search?q=Fever+%26+pain&limit=20');
    expect(catalogPath('Te', 10)).toBe('/api/search?q=Te&limit=10');
    expect(catalogBrowsePath('Fever & pain', 1, 100)).toBe(
      '/api/search?category=Fever+%26+pain&page=1&size=100',
    );

    const urls: string[] = [];
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      urls.push(url);
      if (url.includes('/dosage/doses/')) return json({ dose: { id: 'd', status: 'taken' } });
      if (url.includes('/dosage')) return json(board);
      if (url.includes('/schedules')) return json({ scheduled: 1 });
      if (url.endsWith('/family') && method === 'POST') return json({ member });
      if (url.includes('/family/')) return json({ member });
      if (url.endsWith('/family')) return json({ today: '2026-11-30', members: [member] });
      if (url.endsWith('/medicines') && method === 'POST') return json({ medicine });
      if (url.includes('/medicines/')) return json({ medicine });
      if (url.includes('/prescriptions/')) {
        return json({
          prescription: { id: 'rx', source: 'Doctor', issuedOn: '2026-11-30', lines: [] },
        });
      }
      if (url.endsWith('/prescriptions')) return json({ prescriptions: [] });
      if (url.includes('/api/products/')) {
        return json({
          drug: [
            {
              productId: 'MOOV1',
              productName: 'Moov Cool Therapy Gel',
              displayName: 'Moov',
              prescriptionRequired: false,
              categories: [],
              images: [],
              uses: [],
              sideEffects: [],
              safety: [],
              questions: [],
            },
          ],
          fmcg: [],
        });
      }
      if (url.includes('/api/search')) return json({ drug: [], fmcg: [], total: 0 });
      return json({});
    });
    const api = createCareApi('http://127.0.0.1:8080', fetchImpl);
    const input = {
      memberId: 'm',
      productId: null,
      name: 'Telma',
      doseAmount: 1,
      doseUnit: 'tablet' as const,
      food: 'after' as const,
      weekdays: '1111111',
      startsOn: '2026-11-30',
      endsOn: null,
      stockUnits: 4,
      reminders: true,
      note: null,
      times: ['08:00'],
    };
    const person = {
      displayName: 'Amma',
      relation: 'mother' as const,
      ageYears: 62,
      birthday: null,
      conditions: [],
      allergies: [],
      mobile: null,
      consent: true,
    };

    await api.dosage('access', null, null);
    await api.dosage('access', 'm', '2026-11-30');
    await api.markDose('access', 'd', 'taken');
    await api.family('access');
    await api.createMember('access', person);
    await api.updateMember('access', 'm', person);
    await api.medicine('access', 'med');
    await api.createMedicine('access', input);
    await api.updateMedicine('access', 'med', input);
    await api.completeMedicine('access', 'med');
    await api.prescriptions('access');
    await api.prescription('access', 'rx');
    await expect(
      api.schedule('access', 'rx', 'm', [
        {
          lineId: 'line',
          doseAmount: 1,
          doseUnit: 'tablet',
          food: 'after',
          weekdays: '1111111',
          days: 5,
          stockUnits: 5,
          times: ['08:00'],
        },
      ]),
    ).resolves.toBe(1);
    await expect(api.product('access', 'MOOV 1')).resolves.toMatchObject({
      name: 'Moov',
      productId: 'MOOV1',
    });
    await api.search('access', 'Te');
    await expect(api.browse('access', 'Fever & pain', 1, 100)).resolves.toEqual({
      items: [],
      total: 0,
    });
    await api.refill('access', 'CARE1');

    expect(urls.some((url) => url.endsWith('/api/v1/customer/dosage'))).toBe(true);
    expect(urls.some((url) => url.includes('doses/d/taken'))).toBe(true);
    expect(urls.some((url) => url.includes('/medicines/med/complete'))).toBe(true);
    expect(urls.some((url) => url.endsWith('/cart/lines'))).toBe(true);
    expect(urls.some((url) => url.includes('/api/products/MOOV%201'))).toBe(true);
    expect(urls.some((url) => url.includes('/api/search?q=Te'))).toBe(true);
    expect(urls.some((url) => url.includes('/api/search?category=Fever'))).toBe(true);
  });

  it('falls back to text search when category browse is rejected', async () => {
    const fetchImpl = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('category=')) {
        return {
          status: 400,
          ok: false,
          text: async () => JSON.stringify({ message: 'Query is not valid' }),
        } as Response;
      }
      return json({
        drug: [
          {
            productId: 'DR1',
            productName: 'Crocin',
            displayName: 'Crocin',
            prescriptionRequired: false,
            mrp: '20.00',
          },
        ],
        fmcg: [],
      });
    });
    const api = createCareApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.browse('access', 'Fever & pain', 1, 100)).resolves.toMatchObject({
      total: 1,
      items: [{ productId: 'DR1', name: 'Crocin' }],
    });
  });

  it('reads a legacy catalog page with items', async () => {
    const fetchImpl = jest.fn(async () =>
      json({
        items: [
          {
            productId: 'DR1',
            name: 'Crocin',
            displayName: 'Crocin',
            price: 20,
            image: null,
            rxRequired: false,
            marketerName: null,
            pack: null,
            productForm: null,
            composition: null,
            onlineMrp: '20.00',
            onlinePrice: null,
          },
        ],
        total: 1,
      }),
    );
    const api = createCareApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.browse('access', 'Pain', 1, 25)).resolves.toMatchObject({
      total: 1,
      items: [{ productId: 'DR1', name: 'Crocin' }],
    });
  });
});
