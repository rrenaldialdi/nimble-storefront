import { describe, expect, it } from 'vitest';

import { addMoney, discountPercent, formatMoney, formatMoneyRange, parseMoney } from './money';

describe('parseMoney', () => {
  it('rounds IDR to a whole rupiah', () => {
    expect(parseMoney('375000.0', 'IDR')).toEqual({ amount: 375_000, currencyCode: 'IDR' });
  });

  it('keeps decimals for a currency that has them', () => {
    expect(parseMoney('24.99', 'USD')).toEqual({ amount: 24.99, currencyCode: 'USD' });
  });

  it('throws on an unparseable amount rather than silently producing NaN', () => {
    expect(() => parseMoney('', 'IDR')).toThrow(TypeError);
  });
});

describe('formatMoney', () => {
  it('renders IDR with no decimal places', () => {
    const formatted = formatMoney({ amount: 375_000, currencyCode: 'IDR' });
    expect(formatted).not.toContain(',00');
    expect(formatted).toContain('375');
  });
});

describe('formatMoneyRange', () => {
  it('collapses to one value when the range has no spread', () => {
    const money = { amount: 375_000, currencyCode: 'IDR' };
    expect(formatMoneyRange(money, money)).toBe(formatMoney(money));
  });

  it('shows both ends when prices differ across variants', () => {
    const output = formatMoneyRange(
      { amount: 329_000, currencyCode: 'IDR' },
      { amount: 375_000, currencyCode: 'IDR' },
    );
    expect(output).toContain('–');
  });
});

describe('addMoney', () => {
  it('refuses to add mismatched currencies', () => {
    expect(() =>
      addMoney({ amount: 1, currencyCode: 'IDR' }, { amount: 1, currencyCode: 'USD' }),
    ).toThrow(TypeError);
  });
});

describe('discountPercent', () => {
  it('returns null when there is no compare-at price', () => {
    expect(discountPercent({ amount: 375_000, currencyCode: 'IDR' }, null)).toBeNull();
  });

  it('returns null when compare-at is not actually higher', () => {
    expect(
      discountPercent(
        { amount: 375_000, currencyCode: 'IDR' },
        { amount: 375_000, currencyCode: 'IDR' },
      ),
    ).toBeNull();
  });

  it('rounds down so a discount is never overstated', () => {
    expect(
      discountPercent(
        { amount: 300_000, currencyCode: 'IDR' },
        { amount: 375_000, currencyCode: 'IDR' },
      ),
    ).toBe(20);
  });
});
