import {
  parseCatalogHits,
  parseCatalogPage,
  parseProduct,
  parseDosage,
  parseFamily,
  parseMedicine,
  parseMember,
  parsePrescription,
  parsePrescriptions,
  parseScheduled,
} from './care.schema';

function productBody() {
  return {
    productId: 'SOAP1',
    name: 'Savlon Soap',
    displayName: null as string | null,
    rxRequired: false,
    categories: [] as string[],
    images: [] as string[],
    uses: [] as string[],
    sideEffects: [] as string[],
    safety: [] as unknown[],
    questions: [] as unknown[],
    offers: [] as unknown[],
    similar: [] as unknown[],
  };
}

const dose = {
  id: 'd',
  medicineId: 'm',
  name: 'Telma',
  detail: '1 tablet',
  time: '08:00',
  timeLabel: '8:00 am',
  status: 'pending',
  due: false,
};

const board = {
  date: '2026-11-30',
  today: '2026-11-30',
  memberId: 'self',
  people: [{ id: 'self', name: 'Priya', relation: 'self' }],
  progress: { taken: 1, total: 2, percent: 50, next: 'Telma · 8:00 pm' },
  week: [
    {
      date: '2026-11-30',
      weekday: 'Mon',
      day: 30,
      complete: false,
      today: true,
      selected: true,
      percent: 50,
      total: 2,
    },
  ],
  lowStock: { medicineId: 'm', productId: 'CARE1', title: 'Telma', detail: 'About 4 days' },
  groups: [{ slot: 'morning', taken: 0, total: 1, doses: [dose] }],
  medicines: [{ id: 'm', name: 'Telma', summary: 'daily', stockLine: '4 left', productId: null }],
  prescriptionId: null,
};

const familyMember = {
  id: 'm',
  displayName: 'Amma',
  relation: 'mother',
  ageYears: 62,
  birthday: null,
  conditions: ['diabetes'],
  allergies: ['penicillin'],
  mobile: null,
  consent: true,
  medicineCount: 1,
  dosesTakenToday: 0,
  dosesToday: 1,
};

const medicine = {
  id: 'm',
  memberId: 'self',
  productId: null,
  name: 'Telma',
  doseAmount: 0.5,
  doseUnit: 'tablet',
  food: 'after',
  weekdays: '1111111',
  startsOn: '2026-11-30',
  endsOn: null,
  stockUnits: 4,
  unitsPerDose: 0.5,
  reminders: true,
  note: null,
  times: ['08:00'],
  supplyDays: 4,
};

describe('care schema', () => {
  it('reads a dosage board, family, medicine, and prescription', () => {
    expect(parseDosage(board).lowStock?.title).toBe('Telma');
    expect(
      parseDosage({ ...board, memberId: null, lowStock: null, prescriptionId: 'rx' }).lowStock,
    ).toBeNull();
    expect(parseFamily({ today: '2026-11-30', members: [familyMember] }).members).toHaveLength(1);
    expect(
      parseMember({ member: { ...familyMember, ageYears: null, birthday: '1964-01-02' } }).birthday,
    ).toBe('1964-01-02');
    expect(parseMedicine({ medicine }).doseAmount).toBe(0.5);
    expect(
      parsePrescriptions({
        prescriptions: [{ id: 'rx', source: 'Doctor', issuedOn: '2026-11-30', open: true }],
      }),
    ).toHaveLength(1);
    expect(
      parsePrescription({
        prescription: {
          id: 'rx',
          source: 'Doctor',
          issuedOn: '2026-11-30',
          lines: [
            {
              id: 'line',
              productId: null,
              name: 'Telma',
              doseLabel: '1 tablet',
              scheduled: false,
              rx: true,
            },
          ],
        },
      }).lines[0]?.rx,
    ).toBe(true);
    expect(parseScheduled({ scheduled: 2 })).toBe(2);
    const listed = parseCatalogHits({
      items: [
        {
          productId: 'CARE1',
          name: 'Telma',
          displayName: 'Telma-R',
          price: 25.5,
          image: 'https://img.example/telma.jpg',
          rxRequired: true,
          marketerName: ' GSK ',
          pack: ' ',
          productForm: 'Tablet',
          composition: 'Telmisartan (40mg)',
          onlineMrp: '30.00',
          onlinePrice: '25.50',
        },
      ],
    })[0];
    expect(listed?.name).toBe('Telma-R');
    expect(listed?.price).toBe(25.5);
    expect(listed?.image).toBe('https://img.example/telma.jpg');
    expect(listed?.rxRequired).toBe(true);
    expect(listed?.marketerName).toBe('GSK');
    expect(listed?.pack).toBeNull();
    expect(listed?.productForm).toBe('Tablet');
    expect(listed?.composition).toBe('Telmisartan (40mg)');
    expect(listed?.onlineMrp).toBe('30.00');
    expect(listed?.onlinePrice).toBe('25.50');
    expect(
      parseCatalogHits({
        drug: [
          {
            productId: 'D1',
            productName: 'Telma',
            displayName: 'Telma-R',
            marketerName: 'GSK',
            productForm: 'Tablet',
            mrp: '30.00',
            prescriptionRequired: true,
            package: '15 tablets',
            image: 'https://img.example/telma.jpg',
          },
        ],
        fmcg: [
          {
            productId: 'F1',
            productName: 'Soap',
            displayName: null,
            mrp: null,
            package: null,
          },
        ],
      }),
    ).toEqual([
      expect.objectContaining({
        productId: 'D1',
        name: 'Telma-R',
        price: 30,
        rxRequired: true,
        image: 'https://img.example/telma.jpg',
      }),
      expect.objectContaining({
        productId: 'F1',
        name: 'Soap',
        price: 0,
        rxRequired: false,
        image: null,
      }),
    ]);
    expect(
      parseCatalogHits({
        items: [
          {
            productId: 'CARE1',
            name: 'Telma',
            displayName: null,
            price: 10,
            image: null,
            rxRequired: false,
            marketerName: null,
            onlineMrp: null,
            onlinePrice: null,
          },
        ],
      })[0],
    ).toMatchObject({
      name: 'Telma',
      image: null,
      rxRequired: false,
      marketerName: null,
      pack: null,
      productForm: null,
      composition: null,
    });
    expect(
      parseCatalogHits({
        items: [
          {
            productId: 'CARE1',
            name: 'Telma',
            displayName: '',
            price: 10,
            image: '',
            rxRequired: false,
            onlineMrp: null,
            onlinePrice: null,
          },
        ],
      })[0],
    ).toMatchObject({ name: 'Telma', image: null });
    expect(
      parseCatalogPage({
        items: [
          {
            productId: 'CARE1',
            name: 'Telma',
            displayName: 'Telma-R',
            price: 25.5,
            image: 'https://img.example/telma.jpg',
            rxRequired: false,
            onlineMrp: null,
            onlinePrice: null,
          },
        ],
        total: 1,
      }),
    ).toEqual({
      items: [
        {
          productId: 'CARE1',
          name: 'Telma-R',
          price: 25.5,
          image: 'https://img.example/telma.jpg',
          rxRequired: false,
          marketerName: null,
          pack: null,
          productForm: null,
          composition: null,
          onlineMrp: null,
          onlinePrice: null,
        },
      ],
      total: 1,
    });
  });

  it('rejects a payload that is not the care document', () => {
    expect(() => parseDosage(null)).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, people: null })).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, people: [null] })).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, people: [{ id: '', name: 'Priya', relation: 'self' }] }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, people: [{ id: 'p', name: 'Priya', relation: 'cousin' }] }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, people: [{ id: 'p', name: 'Priya', relation: 1 }] }),
    ).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, progress: null })).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, progress: { taken: 1.5, total: 2, percent: 50, next: null } }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, progress: { taken: '1', total: 2, percent: 50, next: null } }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, progress: { taken: Number.NaN, total: 2, percent: 50, next: null } }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, progress: { taken: 1, total: 2, percent: 50, next: 1 } }),
    ).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, week: [null] })).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, week: [{ ...board.week[0], complete: 'yes' }] })).toThrow(
      'Care could not be read',
    );
    expect(() => parseDosage({ ...board, lowStock: 1 })).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, lowStock: { medicineId: 1 } })).toThrow(
      'Care could not be read',
    );
    expect(() =>
      parseDosage({ ...board, groups: [{ slot: 'noon', taken: 0, total: 1, doses: [] }] }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, groups: [{ slot: 1, taken: 0, total: 1, doses: [] }] }),
    ).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, groups: [null] })).toThrow('Care could not be read');
    expect(() =>
      parseDosage({ ...board, groups: [{ slot: 'morning', taken: 0, total: 1, doses: [null] }] }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({
        ...board,
        groups: [{ slot: 'morning', taken: 0, total: 1, doses: [{ ...dose, status: 'late' }] }],
      }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseDosage({
        ...board,
        groups: [{ slot: 'morning', taken: 0, total: 1, doses: [{ ...dose, status: 1 }] }],
      }),
    ).toThrow('Care could not be read');
    expect(() => parseDosage({ ...board, medicines: [null] })).toThrow('Care could not be read');
    expect(() => parseFamily(null)).toThrow('Care could not be read');
    expect(() => parseFamily({ today: '2026-11-30', members: [null] })).toThrow(
      'Care could not be read',
    );
    expect(() =>
      parseFamily({ today: '2026-11-30', members: [{ ...familyMember, conditions: [1] }] }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseFamily({ today: '2026-11-30', members: [{ ...familyMember, ageYears: 1.5 }] }),
    ).toThrow('Care could not be read');
    expect(() => parseMember(null)).toThrow('Care could not be read');
    expect(() => parseMember({ member: null })).toThrow('Care could not be read');
    expect(() =>
      parseMedicine({ medicine: { ...medicine, doseUnit: 'drop', food: 'after' } }),
    ).toThrow('Care could not be read');
    expect(() =>
      parseMedicine({ medicine: { ...medicine, doseUnit: 'tablet', food: 'with' } }),
    ).toThrow('Care could not be read');
    expect(() => parseMedicine({ medicine: { ...medicine, doseUnit: 1, food: 'after' } })).toThrow(
      'Care could not be read',
    );
    expect(() => parseMedicine(null)).toThrow('Care could not be read');
    expect(() => parsePrescriptions(null)).toThrow('Care could not be read');
    expect(() => parsePrescriptions({ prescriptions: [null] })).toThrow('Care could not be read');
    expect(() => parsePrescription(null)).toThrow('Care could not be read');
    expect(() => parsePrescription({ prescription: null })).toThrow('Care could not be read');
    expect(() =>
      parsePrescription({
        prescription: { id: 'rx', source: 'Doctor', issuedOn: '2026-11-30', lines: [null] },
      }),
    ).toThrow('Care could not be read');
    expect(() => parseScheduled(null)).toThrow('Care could not be read');
    expect(() => parseScheduled({ scheduled: 1.5 })).toThrow('Care could not be read');
    expect(parseCatalogHits({ drug: null, fmcg: null })).toEqual([]);
    expect(
      parseCatalogHits({
        drug: [
          {
            productId: 'D2',
            productName: 'Dolo',
            displayName: null,
            mrp: 'nope',
            prescriptionRequired: true,
          },
        ],
      })[0],
    ).toMatchObject({ name: 'Dolo', price: 0 });
    expect(
      parseCatalogHits({
        drug: [{ productId: 'D3', name: 'Crocin', prescriptionRequired: false }],
      })[0]?.name,
    ).toBe('Crocin');
    expect(() => parseCatalogHits(null)).toThrow('Care could not be read');
    expect(() => parseCatalogHits({ items: [null] })).toThrow('Care could not be read');
    expect(() =>
      parseCatalogHits({
        items: [
          {
            productId: 'CARE1',
            name: 'Telma',
            displayName: null,
            price: 10,
            image: null,
            rxRequired: false,
            marketerName: 1,
            onlineMrp: null,
            onlinePrice: null,
          },
        ],
      }),
    ).toThrow('Care could not be read');
    const product = parseProduct({
      productId: 'MOOV1',
      name: 'Moov Cool Therapy Gel',
      displayName: 'Moov',
      marketerName: ' Reckitt ',
      pack: ' ',
      productForm: 'Gel',
      composition: 'Diclofenac (1% w/w)',
      rxRequired: false,
      categories: ['Fever & Pain'],
      images: ['https://img.example/moov.png'],
      introduction: 'Soothes pain',
      benefits: null,
      howToUse: 'Apply a thin layer',
      ifMiss: null,
      storage: null,
      mrp: '44.00',
      uses: ['Muscle pain'],
      sideEffects: [],
      safety: [{ topic: 'Pregnancy', level: null, detail: 'Ask a doctor' }],
      questions: [{ question: 'How often?', answer: 'Twice a day' }],
      offers: [
        {
          pharmacyId: 'p1',
          pharmacyName: 'HealthFirst Chemist',
          distanceKm: 0.8,
          onlineMrp: '44.00',
          onlinePrice: '38.00',
          deliveryCharge: { amount: '0.00', distanceKm: 0.8 },
          licenceNumber: null,
          pharmacistName: 'Meena Rao',
          city: 'Bengaluru',
          closesOn: '21:00',
          closed: false,
        },
      ],
      similar: [
        {
          productId: 'S0',
          name: 'Volini',
          displayName: null,
          price: 71,
          image: null,
          rxRequired: false,
          onlineMrp: null,
          onlinePrice: null,
        },
      ],
    });
    expect(product.name).toBe('Moov');
    expect(product.marketerName).toBe('Reckitt');
    expect(product.pack).toBeNull();
    expect(product.offers[0]?.pharmacyName).toBe('HealthFirst Chemist');
    expect(product.similar[0]?.name).toBe('Volini');
    expect(
      parseProduct({
        drug: [
          {
            productId: 'MOOV1',
            productName: 'Moov Cool Therapy Gel',
            displayName: 'Moov',
            prescriptionRequired: false,
            package: '50 g',
            mrp: '44.00',
          },
        ],
        fmcg: [],
      }),
    ).toMatchObject({ productId: 'MOOV1', name: 'Moov', pack: '50 g', offers: [], similar: [] });
    expect(
      parseProduct({
        drug: [],
        fmcg: [
          {
            productId: 'SOAP1',
            productName: 'Savlon Soap',
            displayName: '',
            information: 'Cleans',
            directionsForUse: 'Use daily',
            benefits: ['Mild'],
            safety: ['For external use'],
            images: [],
            categories: [],
          },
        ],
      }).howToUse,
    ).toBe('Use daily');
    expect(
      parseProduct({
        drug: [],
        fmcg: [{ productId: 'SOAP2', productName: 'Plain Soap' }],
      }),
    ).toMatchObject({ productId: 'SOAP2', benefits: null, safety: [], howToUse: null });
    expect(() => parseCatalogHits({ drug: [null] })).toThrow('Care could not be read');
    expect(() => parseProduct({ drug: [null], fmcg: [] })).toThrow('Care could not be read');
    expect(() => parseProduct({ drug: [], fmcg: [null] })).toThrow('Care could not be read');
    expect(() => parseProduct({ drug: [], fmcg: [] })).toThrow('Care could not be read');
    expect(
      parseProduct({
        productId: 'SOAP1',
        name: 'Savlon Soap',
        displayName: '',
        rxRequired: false,
        categories: [],
        images: [],
        uses: [],
        sideEffects: [],
        safety: [{ topic: null, level: null, detail: 'For external use' }],
        questions: [],
        offers: [],
        similar: [],
      }).name,
    ).toBe('Savlon Soap');
    expect(() => parseProduct(null)).toThrow('Care could not be read');
    expect(() => parseProduct({ ...productBody(), safety: [null] })).toThrow(
      'Care could not be read',
    );
    expect(() => parseProduct({ ...productBody(), questions: [null] })).toThrow(
      'Care could not be read',
    );
    expect(() => parseProduct({ ...productBody(), offers: [null] })).toThrow(
      'Care could not be read',
    );
    expect(() =>
      parseProduct({
        ...productBody(),
        offers: [
          {
            pharmacyId: 'p1',
            pharmacyName: 'HealthFirst',
            distanceKm: 1,
            onlineMrp: '1.00',
            onlinePrice: '1.00',
            deliveryCharge: null,
            licenceNumber: null,
            pharmacistName: null,
            city: null,
            closesOn: null,
            closed: false,
          },
        ],
      }),
    ).toThrow('Care could not be read');
    expect(() => parseProduct({ ...productBody(), similar: [null] })).toThrow(
      'Care could not be read',
    );
    expect(() => parseCatalogPage(null)).toThrow('Care could not be read');
    expect(() => parseCatalogPage({ items: [], total: 1.5 })).toThrow('Care could not be read');
  });
});
