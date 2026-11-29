import { parseCart } from './cart.schema';

describe('parseCart', () => {
  it('reads a cart with or without a coupon', () => {
    expect(parseCart({ lines: [{}], coupon: null })).toEqual({
      lineCount: 1,
      couponCode: null,
      couponProblem: null,
    });
    expect(
      parseCart({
        lines: [{}, {}],
        coupon: { code: ' SAVE ', problem: ' Not valid ' },
      }),
    ).toEqual({
      lineCount: 2,
      couponCode: 'SAVE',
      couponProblem: 'Not valid',
    });
    expect(
      parseCart({
        lines: [],
        coupon: { code: 'SAVE', problem: null },
      }),
    ).toEqual({
      lineCount: 0,
      couponCode: 'SAVE',
      couponProblem: null,
    });
  });

  it('rejects a cart the app cannot read', () => {
    expect(() => parseCart(null)).toThrow('Cart could not be read');
    expect(() => parseCart({ lines: [], coupon: 'x' })).toThrow('Cart could not be read');
    expect(() => parseCart({ lines: [], coupon: { code: '', problem: null } })).toThrow(
      'Cart could not be read',
    );
    expect(() => parseCart({ lines: [], coupon: { code: 'SAVE', problem: '' } })).toThrow(
      'Cart could not be read',
    );
    expect(() => parseCart({ lines: [], coupon: { code: 1, problem: null } })).toThrow(
      'Cart could not be read',
    );
    expect(() => parseCart({ lines: [], coupon: { code: 'SAVE', problem: 1 } })).toThrow(
      'Cart could not be read',
    );
  });
});
