import { parseCase, parseCasePage, parseMessage } from './support.schema';

const message = {
  id: 'm1',
  authorId: 'account-1',
  authorName: '',
  body: 'Hello',
  createdAt: '2026-12-06T10:00:00.000Z',
};

const item = {
  id: 'case-1',
  ticketNumber: 'TKT-1',
  subject: 'Late order',
  category: 'Orders',
  status: 'waiting',
  assigneeName: null,
  createdAt: '2026-12-06T10:00:00.000Z',
  resolvedAt: null,
};

describe('support schema', () => {
  it('reads a page, a case, and a message', () => {
    expect(parseCasePage({ cases: [item], page: 1, size: 25, total: 1 }).cases).toHaveLength(1);
    expect(parseCase({ ...item, assigneeName: 'Nia', messages: [message] }).assigneeName).toBe(
      'Nia',
    );
    expect(parseMessage({ ...message, authorName: 'Nia' }).authorName).toBe('Nia');
    expect(parseMessage({ ...message, imageUrl: 'https://cdn.example/a.jpg' }).imageUrl).toBe(
      'https://cdn.example/a.jpg',
    );
    expect(parseMessage({ ...message, body: '', imageUrl: 'https://cdn.example/a.jpg' }).body).toBe(
      '',
    );
    expect(parseMessage({ ...message, imageUrl: null }).imageUrl).toBeNull();
    expect(parseMessage({ ...message, imageUrl: '' }).imageUrl).toBeNull();
    expect(
      parseMessage({ ...message, body: 'Photo', imageUrl: null, hasImage: true }).imageUrl,
    ).toBe('/api/v1/support/messages/m1/image');
  });

  it('rejects a case that cannot be read', () => {
    expect(() => parseCasePage(null)).toThrow('Support could not be read');
    expect(() => parseCasePage({ cases: [], page: 1, size: 1.2, total: 1 })).toThrow(
      'Support could not be read',
    );
    expect(() => parseCasePage({ cases: [], page: 1.5, size: 25, total: 1 })).toThrow(
      'Support could not be read',
    );
    expect(() => parseCasePage({ cases: [], page: 1, size: 25, total: '1' })).toThrow(
      'Support could not be read',
    );
    expect(() => parseCasePage({ cases: [null], page: 1, size: 25, total: 0 })).toThrow(
      'Support could not be read',
    );
    expect(() => parseCase(null)).toThrow('Support could not be read');
    expect(() => parseCase({ ...item, status: 'lost' })).toThrow('Support could not be read');
    expect(() => parseCase({ ...item, status: 1 })).toThrow('Support could not be read');
    expect(() => parseCase({ ...item, subject: 1 })).toThrow('Support could not be read');
    expect(() => parseCase({ ...item, id: '' })).toThrow('Support could not be read');
    expect(() => parseCase({ ...item, assigneeName: 1 })).toThrow('Support could not be read');
    expect(() => parseCase({ ...item, messages: {} })).toThrow('Support could not be read');
    expect(() => parseCase({ ...item, messages: [null] })).toThrow('Support could not be read');
    expect(() => parseMessage(null)).toThrow('Support could not be read');
    expect(() => parseMessage({ ...message, body: '' })).toThrow('Support could not be read');
    expect(() => parseMessage({ ...message, body: 1 })).toThrow('Support could not be read');
    expect(() => parseMessage({ ...message, imageUrl: 1 })).toThrow('Support could not be read');
    expect(() => parseMessage({ ...message, body: '', imageUrl: '' })).toThrow(
      'Support could not be read',
    );
  });
});
