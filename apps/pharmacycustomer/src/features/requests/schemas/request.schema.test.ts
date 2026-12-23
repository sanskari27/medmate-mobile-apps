import { parseRequest, parseRequests } from './request.schema';
import { requestBody, requestProblem } from '../utils/form';
import {
  asSoon,
  latestOpenRequest,
  prescriptionAnswer,
  requestCount,
  requestReference,
  requestSentTitle,
  requestStatus,
  requestWaiting,
  sentPhrase,
  teamCalls,
  wantedWhen,
} from '../utils/copy';
import type { MedicineRequestDraft } from '../types/request';

const summary = {
  id: 'rq',
  customerPhone: '+919800000000',
  name: 'Thyronorm',
  qty: 1,
  prescription: 'unsure',
  timing: 'asap',
  neededAt: null,
  status: 'pending',
  createdAt: '2026-11-28T10:00:00Z',
  reviewedAt: null,
};

const draft: MedicineRequestDraft = {
  name: ' Thyronorm ',
  details: ' ',
  qty: 1,
  prescription: 'unsure',
  prescriptionUploadId: null,
  timing: 'asap',
  neededAt: null,
  addressId: 'addr',
  phone: '9845012345',
  note: '',
};

describe('medicine request schema and form', () => {
  it('reads a list and a detail', () => {
    expect(parseRequests({ requests: [summary] })[0]?.name).toBe('Thyronorm');
    expect(
      parseRequest({
        ...summary,
        accountId: 'acct',
        details: '50 mcg',
        prescriptionUploadId: 'up',
        addressId: 'addr',
        addressLine: 'Home',
        phone: '+919845012345',
        note: 'Soon',
        rejectionReason: 'Out of stock',
        neededAt: '2026-12-01T10:00:00Z',
        reviewedAt: '2026-11-28T12:00:00Z',
      }).addressLine,
    ).toBe('Home');
    expect(parseRequest(summary)).toMatchObject({
      id: 'rq',
      accountId: '',
      addressLine: '',
      phone: '+919800000000',
    });
  });

  it('rejects a body the server did not send', () => {
    expect(() => parseRequests({})).toThrow('Request could not be read');
    expect(() => parseRequests({ requests: [{ ...summary, status: 'open' }] })).toThrow(
      'Request could not be read',
    );
    expect(() => parseRequests({ requests: [{ ...summary, qty: 1.2 }] })).toThrow(
      'Request could not be read',
    );
    expect(() => parseRequests({ requests: [null] })).toThrow('Request could not be read');
    expect(() => parseRequests({ requests: [{ ...summary, timing: 'later' }] })).toThrow(
      'Request could not be read',
    );
    expect(() => parseRequests({ requests: [{ ...summary, prescription: 'maybe' }] })).toThrow(
      'Request could not be read',
    );
    expect(() => parseRequests({ requests: [{ ...summary, name: '' }] })).toThrow(
      'Request could not be read',
    );
    expect(() =>
      parseRequest({
        ...summary,
        accountId: 'acct',
        addressLine: 'Home',
        phone: '+919845012345',
        details: 1,
        prescriptionUploadId: null,
        addressId: null,
        note: null,
        rejectionReason: null,
      }),
    ).toThrow('Request could not be read');
  });

  it('checks a draft and builds the body', () => {
    const now = new Date('2026-11-28T12:00:00Z');
    expect(requestProblem(draft, now)).toBeNull();
    expect(requestProblem({ ...draft, name: ' ' }, now)).toBe('Enter the medicine name');
    expect(requestProblem({ ...draft, name: 'a'.repeat(121) }, now)).toBe(
      'Medicine name is too long',
    );
    expect(requestProblem({ ...draft, details: 'a'.repeat(241) }, now)).toMatch(/too long/);
    expect(requestProblem({ ...draft, qty: 0 }, now)).toMatch(/Quantity/);
    expect(requestProblem({ ...draft, qty: 1.5 }, now)).toMatch(/Quantity/);
    expect(
      requestProblem({ ...draft, timing: 'scheduled', neededAt: '2026-12-01T10:00:00Z' }, now),
    ).toBeNull();
    expect(requestProblem({ ...draft, timing: 'scheduled', neededAt: null }, now)).toBe(
      'Choose a delivery time',
    );
    expect(
      requestProblem({ ...draft, timing: 'scheduled', neededAt: '2026-11-28T11:00:00Z' }, now),
    ).toBe('Choose a later delivery time');
    expect(requestProblem({ ...draft, addressId: '' }, now)).toBe('Choose a delivery address');
    expect(requestProblem({ ...draft, phone: '123' }, now)).toBe('Enter an Indian mobile number');
    expect(requestProblem({ ...draft, note: 'a'.repeat(501) }, now)).toBe('Note is too long');
    expect(
      requestBody({
        ...draft,
        details: '50 mcg',
        note: 'Soon',
        timing: 'scheduled',
        neededAt: '2026-12-01T10:00:00Z',
      }),
    ).toMatchObject({
      name: 'Thyronorm',
      details: '50 mcg',
      phone: '+919845012345',
      note: 'Soon',
      neededAt: '2026-12-01T10:00:00Z',
    });
    expect(requestBody(draft).details).toBeNull();
    expect(requestCount(1, 2)).toBe('1 open · 2 in all');
    expect(requestCount(0, 0)).toBe('0 open · 0 in all');
    expect(requestStatus('completed')).toBe('Completed');
    expect(requestStatus('rejected')).toBe('Rejected');
    expect(requestStatus('cancelled')).toBe('Cancelled');
    expect(requestStatus('pending')).toBe('Request sent');
    expect(requestStatus('other')).toBe('other');
    expect(teamCalls('+91 98765 43210')).toBe('The team calls you at +91 98765 43210.');
    expect(requestReference('RQ-50317')).toBe('#RQ-50317');
    expect(requestReference('#RQ-50317')).toBe('#RQ-50317');
    expect(requestReference('550e8400-e29b-41d4-a716-446655440000')).toBe('#5e4a4');
    expect(requestReference('#550e8400-e29b-41d4-a716-446655440000')).toBe('#5e4a4');
    expect(requestSentTitle('RQ-50317')).toBe('Request #RQ-50317 sent');
    expect(requestSentTitle('550e8400-e29b-41d4-a716-446655440000')).toBe('Request #5e4a4 sent');
    expect(requestWaiting('pending')).toBe('Waiting for the MedMate team to start checking.');
    expect(requestWaiting('completed')).toContain('arranged');
    expect(requestWaiting('rejected')).toContain('could not');
    expect(requestWaiting('cancelled')).toContain('cancelled');
    expect(requestWaiting('other')).toContain('Waiting');
    expect(prescriptionAnswer('required')).toBe('Needs one');
    expect(prescriptionAnswer('not_required')).toBe('Not needed');
    expect(prescriptionAnswer('unsure')).toBe('Not sure');
    expect(prescriptionAnswer('other')).toBe('other');
    expect(wantedWhen('asap', null)).toBe(asSoon);
    expect(wantedWhen('scheduled', null)).toBe('Scheduled');
    expect(wantedWhen('scheduled', 'not-a-date')).toBe('Scheduled');
    expect(wantedWhen('scheduled', '2026-12-01T10:00:00Z')).toContain('Dec');
    const sentAt = new Date('2026-11-29T10:00:00Z');
    expect(sentPhrase('nope', sentAt)).toBe('nope');
    expect(sentPhrase('2026-11-29T09:59:30Z', sentAt)).toBe('sent just now');
    expect(sentPhrase('2026-11-29T09:59:00Z', sentAt)).toBe('sent 1 minute ago');
    expect(sentPhrase('2026-11-29T09:55:00Z', sentAt)).toBe('sent 5 minutes ago');
    expect(sentPhrase('2026-11-29T09:00:00Z', sentAt)).toBe('sent 1 hour ago');
    expect(sentPhrase('2026-11-29T07:00:00Z', sentAt)).toBe('sent 3 hours ago');
    expect(sentPhrase('2026-11-27T10:00:00Z', sentAt)).toContain('sent ');
    expect(latestOpenRequest([])).toBeNull();
    expect(
      latestOpenRequest([{ status: 'completed', createdAt: '2026-11-29T10:00:00Z', id: 'a' }]),
    ).toBeNull();
    expect(
      latestOpenRequest([
        { status: 'pending', createdAt: '2026-11-28T10:00:00Z', id: 'old' },
        { status: 'pending', createdAt: '2026-11-29T10:00:00Z', id: 'new' },
        { status: 'pending', createdAt: '2026-11-27T10:00:00Z', id: 'older' },
        { status: 'completed', createdAt: '2026-11-30T10:00:00Z', id: 'done' },
      ])?.id,
    ).toBe('new');
  });
});
