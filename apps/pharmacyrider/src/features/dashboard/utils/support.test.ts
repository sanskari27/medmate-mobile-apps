import {
  appendMessage,
  supportAssignee,
  supportClock,
  supportInitial,
  supportPhotoSource,
  supportStatusLabel,
  supportTimeAgo,
} from './support';

const now = Date.parse('2026-12-06T12:00:00.000Z');

describe('support labels', () => {
  it('names the status, the agent, and how long ago', () => {
    expect(supportStatusLabel('waiting')).toBe('Waiting for support');
    expect(supportStatusLabel('open')).toBe('Open');
    expect(supportStatusLabel('resolved')).toBe('Resolved');
    expect(supportAssignee(null)).toBeNull();
    expect(supportAssignee('')).toBeNull();
    expect(supportAssignee('Nia')).toBe('Picked up by Nia');
    expect(appendMessage(null, { id: 'm' })).toBeNull();
    const blank: { messages?: { id: string }[] } = {};
    expect(appendMessage(blank, { id: 'm' })?.messages).toEqual([{ id: 'm' }]);
    expect(supportTimeAgo('not-a-date', now)).toBe('');
    expect(supportTimeAgo('2026-12-06T12:00:10.000Z', now)).toBe('just now');
    expect(supportTimeAgo('2026-12-06T11:55:00.000Z', now)).toBe('5 m ago');
    expect(supportTimeAgo('2026-12-06T10:00:00.000Z', now)).toBe('2 h ago');
    expect(supportTimeAgo('2026-12-03T12:00:00.000Z', now)).toBe('3 d ago');
    expect(supportInitial('  lane  ')).toBe('L');
    expect(supportInitial('   ')).toBe('?');
    expect(supportClock('not-a-date')).toBe('');
    expect(supportClock('2026-12-06T10:01:00.000Z')).toBe('10:01 am');
    expect(supportClock('2026-12-06T00:05:00.000Z')).toBe('12:05 am');
    expect(supportClock('2026-12-06T12:15:00.000Z')).toBe('12:15 pm');
    expect(supportClock('2026-12-06T15:04:00.000Z')).toBe('3:04 pm');
    expect(
      supportPhotoSource(
        'https://pharmacy-crm.medmate.in/api/v1/support/messages/m1/image',
        'token',
        'https://pharmacy-crm.medmate.in',
      ),
    ).toEqual({
      uri: 'https://pharmacy-crm.medmate.in/api/v1/support/messages/m1/image',
      headers: { Authorization: 'Bearer token' },
    });
    expect(supportPhotoSource('data:image/jpeg;base64,aa', 'token', 'https://api.example')).toEqual(
      {
        uri: 'data:image/jpeg;base64,aa',
      },
    );
    expect(
      supportPhotoSource('https://cdn.example/a.jpg', 'token', 'https://pharmacy-crm.medmate.in'),
    ).toEqual({ uri: 'https://cdn.example/a.jpg' });
    expect(
      supportPhotoSource(
        'https://pharmacy-crm.medmate.in/api/v1/support/messages/m1/image',
        '',
        'https://pharmacy-crm.medmate.in',
      ),
    ).toEqual({
      uri: 'https://pharmacy-crm.medmate.in/api/v1/support/messages/m1/image',
    });
  });
});
