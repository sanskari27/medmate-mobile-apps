import { prescriptionFileProblem, prescriptionFileType } from './file';
import {
  approvedNotice,
  coveredLabel,
  detailLead,
  fileKind,
  headlineAccent,
  latestUploadStatus,
  lineTitle,
  listLead,
  listMedicines,
  medicinesPending,
  medicinesReady,
  medicinesRejected,
  pendingNotice,
  prescriptionsCount,
  rejectedFallback,
  reviewNotice,
  sentOn,
  sentWhen,
  statusLabel,
  uploadReference,
} from './copy';

describe('prescription file rules', () => {
  it('accepts a pdf and rejects heic, the wrong type, and a large file', () => {
    expect(prescriptionFileProblem('rx.pdf', 'application/pdf', 10)).toBeNull();
    expect(prescriptionFileProblem('rx.jpg', 'image/jpeg; charset=binary', 10)).toBeNull();
    expect(prescriptionFileProblem('rx.heic', 'image/jpeg', 10)).toBe(
      'Save the photo as JPEG. HEIC is not accepted',
    );
    expect(prescriptionFileProblem('rx.jpg', 'image/heic', 10)).toMatch(/HEIC/);
    expect(prescriptionFileProblem('note.txt', 'text/plain', 10)).toBe(
      'Prescription must be a PDF or image',
    );
    expect(prescriptionFileProblem('rx.pdf', 'application/pdf', 7 * 1024 * 1024)).toBe(
      'Prescription file is too large',
    );
    expect(prescriptionFileType('rx.jpg', null)).toBe('image/jpeg');
    expect(prescriptionFileType('rx.jpeg', 'image/jpg')).toBe('image/jpeg');
    expect(prescriptionFileType('rx.jpg', 'image/pjpeg')).toBe('image/jpeg');
    expect(prescriptionFileType('scan.pdf', 'application/octet-stream')).toBe('application/pdf');
    expect(prescriptionFileType('page.png', '')).toBe('image/png');
    expect(prescriptionFileType('page.webp', undefined)).toBe('image/webp');
    expect(prescriptionFileType('page.heic', null)).toBe('image/heic');
    expect(prescriptionFileType('note.txt', null)).toBe('application/octet-stream');
    expect(prescriptionFileType('note.txt', 'application/octet-stream')).toBe(
      'application/octet-stream',
    );
    expect(prescriptionFileType('note.txt', 'text/plain')).toBe('text/plain');
    expect(prescriptionFileProblem('rx.jpg', 'application/octet-stream', 10)).toBeNull();
  });

  it('names a count and a status', () => {
    expect(prescriptionsCount(0)).toBe('0 prescriptions on file');
    expect(prescriptionsCount(1)).toBe('1 prescription on file');
    expect(statusLabel('pending')).toBe('Under review');
    expect(statusLabel('approved')).toBe('Verified');
    expect(statusLabel('rejected')).toBe('Rejected');
    expect(statusLabel('other')).toBe('other');
    expect(fileKind('application/pdf')).toBe('PDF');
    expect(fileKind('image/jpeg; charset=binary')).toBe('JPEG');
    expect(fileKind('image/png')).toBe('PNG');
    expect(fileKind('image/webp')).toBe('WebP');
    expect(fileKind('image/gif')).toBe('image/gif');
    expect(fileKind('   ')).toBe('   ');
    expect(sentOn('2026-11-28T10:00:00Z')).toBe('28 Nov 2026, 15:30');
    expect(sentOn('not-a-date')).toBe('not-a-date');
    expect(detailLead('pending')).toBe('1 prescription on file · latest under review');
    expect(detailLead('approved')).toBe('1 prescription on file · latest verified');
    expect(detailLead('rejected')).toBe('1 prescription on file · latest rejected');
    expect(detailLead('other')).toBe('1 prescription on file');
    expect(coveredLabel(0)).toBe('0 medicines covered');
    expect(coveredLabel(1)).toBe('1 medicine covered');
    expect(coveredLabel(2)).toBe('2 medicines covered');
    expect(headlineAccent('approved')).toBe('is verified');
    expect(headlineAccent('rejected')).toBe('was rejected');
    expect(headlineAccent('pending')).toBe('is under review');
    expect(lineTitle('Crocin', 1)).toBe('Crocin');
    expect(lineTitle('Crocin', 2)).toBe('Crocin · 2');
    expect(uploadReference('UP-482913')).toBe('#U4');
    expect(uploadReference('#UP-1')).toBe('#U1');
    expect(uploadReference('550e8400-e29b-41d4-a716-446655440000')).toBe('#5e4a4');
    expect(reviewNotice('pending', null)).toBe(pendingNotice);
    expect(reviewNotice('approved', null)).toBe(approvedNotice);
    expect(reviewNotice('rejected', 'Blurry')).toBe('Blurry');
    expect(reviewNotice('rejected', null)).toBe(rejectedFallback);
    expect(reviewNotice('rejected', '')).toBe(rejectedFallback);
    expect(reviewNotice('other', null)).toBe(pendingNotice);
    expect(listLead(0, null)).toBe('0 prescriptions on file');
    expect(listLead(2, 'approved')).toBe('2 prescriptions on file · latest verified');
    expect(listLead(1, 'rejected')).toBe('1 prescription on file · latest rejected');
    expect(listLead(1, 'pending')).toBe('1 prescription on file · latest under review');
    expect(listLead(1, 'other')).toBe('1 prescription on file');
    expect(latestUploadStatus([])).toBeNull();
    expect(latestUploadStatus([{ status: 'pending', createdAt: '2026-11-28T10:00:00Z' }])).toBe(
      'pending',
    );
    expect(
      latestUploadStatus([
        { status: 'approved', createdAt: '2026-11-28T10:00:00Z' },
        { status: 'pending', createdAt: '2026-11-28T12:00:00Z' },
        { status: 'rejected', createdAt: '2026-11-27T10:00:00Z' },
      ]),
    ).toBe('pending');
    expect(listMedicines('approved')).toBe(medicinesReady);
    expect(listMedicines('rejected')).toBe(medicinesRejected);
    expect(listMedicines('pending')).toBe(medicinesPending);
    const sent = '2026-11-28T10:00:00Z';
    expect(sentWhen(sent, new Date('2026-11-28T12:00:00Z'))).toBe('Today, 3:30 pm');
    expect(sentWhen(sent, new Date('2026-11-29T04:00:00Z'))).toBe('Yesterday, 3:30 pm');
    expect(sentWhen(sent, new Date('2026-12-05T00:00:00Z'))).toBe('28 Nov 2026, 15:30');
    expect(sentWhen('not-a-date')).toBe('not-a-date');
  });
});
