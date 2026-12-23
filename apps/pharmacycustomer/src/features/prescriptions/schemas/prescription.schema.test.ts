import { parseUpload, parseUploads } from './prescription.schema';

const summary = {
  id: 'up',
  customerPhone: '+919800000000',
  fileName: 'rx.pdf',
  contentType: 'application/pdf',
  status: 'pending',
  createdAt: '2026-11-28T10:00:00Z',
  reviewedAt: '2026-11-28T12:00:00Z',
  pages: [{ index: 0, fileName: 'rx.pdf', contentType: 'application/pdf' }],
};

describe('prescription schema', () => {
  it('reads a list and a detail', () => {
    expect(parseUploads({ uploads: [summary] })).toEqual([summary]);
    expect(
      parseUpload({
        ...summary,
        status: 'approved',
        accountId: 'acct',
        rejectionReason: null,
        lines: [{ productId: 'IN1', name: 'Crocin', qty: 2 }],
      }).lines,
    ).toEqual([{ productId: 'IN1', name: 'Crocin', qty: 2 }]);
  });

  it('rejects a body the server did not send', () => {
    expect(() => parseUploads(null)).toThrow('Prescription could not be read');
    expect(() => parseUploads({ uploads: [null] })).toThrow('Prescription could not be read');
    expect(() => parseUploads({ uploads: [{ ...summary, status: 'open' }] })).toThrow(
      'Prescription could not be read',
    );
    expect(() => parseUploads({ uploads: [{ ...summary, id: '' }] })).toThrow(
      'Prescription could not be read',
    );
    expect(() => parseUpload({ ...summary, accountId: 'acct', lines: null })).toThrow(
      'Prescription could not be read',
    );
    expect(() =>
      parseUpload({ ...summary, accountId: 'acct', rejectionReason: 1, lines: [] }),
    ).toThrow('Prescription could not be read');
    expect(() =>
      parseUpload({
        ...summary,
        accountId: 'acct',
        rejectionReason: null,
        lines: [{ productId: 'IN1', name: 'Crocin', qty: 1.5 }],
      }),
    ).toThrow('Prescription could not be read');
    expect(() =>
      parseUpload({
        ...summary,
        accountId: 'acct',
        rejectionReason: null,
        lines: [{ productId: 'IN1', name: 'Crocin', qty: '2' }],
      }),
    ).toThrow('Prescription could not be read');
    expect(() =>
      parseUpload({ ...summary, accountId: 'acct', rejectionReason: null, lines: [null] }),
    ).toThrow('Prescription could not be read');
    expect(() => parseUploads({ uploads: [{ ...summary, pages: [] }] })).toThrow(
      'Prescription could not be read',
    );
    expect(() => parseUploads({ uploads: [{ ...summary, pages: [null] }] })).toThrow(
      'Prescription could not be read',
    );
    expect(() =>
      parseUploads({
        uploads: [{ ...summary, pages: [{ index: 1.5, fileName: 'a', contentType: 'b' }] }],
      }),
    ).toThrow('Prescription could not be read');
  });

  it('fills a missing pages list from the first file', () => {
    const { pages: _pages, ...legacy } = summary;
    expect(parseUploads({ uploads: [legacy] })[0].pages).toEqual([
      { index: 0, fileName: 'rx.pdf', contentType: 'application/pdf' },
    ]);
  });
});
