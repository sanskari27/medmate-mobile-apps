import { helpFaqs, helpTopicRows, openedQuestion, visibleFaqs } from './help';

describe('rider help topics', () => {
  it('filters by topic until a search is typed', () => {
    expect(helpTopicRows().map((row) => row.length)).toEqual([3, 3]);
    expect(visibleFaqs('Pickup', '  ').map((item) => item.question)).toEqual(
      helpFaqs.filter((item) => item.topic === 'Pickup').map((item) => item.question),
    );
    expect(visibleFaqs('Pay', 'zzzz')).toEqual([]);
    expect(visibleFaqs('Orders', 'Seal').every((item) => item.topic === 'Pickup')).toBe(true);
    expect(visibleFaqs('Orders', 'payout').map((item) => item.question)).toEqual([
      'When do I get paid?',
    ]);
    expect(visibleFaqs('Missing', '')).toEqual([]);
    expect(openedQuestion('Orders')).toBe('Why am I not getting orders?');
    expect(openedQuestion('Missing')).toBeNull();
  });
});
