import { myOrdersDetail } from './copy';

describe('myOrdersDetail', () => {
  it('formats order counts', () => {
    expect(myOrdersDetail(0, 0)).toBe('No orders yet');
    expect(myOrdersDetail(1, 0)).toBe('1 order');
    expect(myOrdersDetail(2, 0)).toBe('2 orders');
    expect(myOrdersDetail(1, 1)).toBe('1 order · 1 in progress');
    expect(myOrdersDetail(3, 2)).toBe('3 orders · 2 in progress');
  });
});
