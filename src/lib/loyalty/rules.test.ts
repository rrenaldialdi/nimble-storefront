import { describe, expect, it } from 'vitest';

import {
  DEFAULT_RULES,
  checkRedeem,
  effectiveRate,
  expiresAt,
  maxRedeemable,
  pointsEarned,
  pointsForValue,
  redemptionValue,
} from './rules';

const idr = (amount: number) => ({ amount, currencyCode: 'IDR' });

describe('effectiveRate', () => {
  it('states what the default programme actually gives back', () => {
    // 1 point per Rp1.000, each worth Rp100, is ten percent. Written here so
    // that changing either side of the ratio fails loudly rather than quietly
    // handing the client a more expensive programme than they agreed to.
    expect(effectiveRate()).toBeCloseTo(0.1, 10);
  });

  it('tracks a change to either side of the ratio', () => {
    expect(effectiveRate({ ...DEFAULT_RULES, rupiahPerPoint: 20 })).toBeCloseTo(0.02, 10);
    expect(effectiveRate({ ...DEFAULT_RULES, pointsPerRupiah: 1 / 5000 })).toBeCloseTo(0.02, 10);
  });
});

describe('pointsEarned', () => {
  it('rounds down, so a part point is never credited', () => {
    expect(pointsEarned(idr(375_000))).toBe(375);
    expect(pointsEarned(idr(375_999))).toBe(375);
  });

  it('earns nothing on an empty or refunded-to-zero order', () => {
    expect(pointsEarned(idr(0))).toBe(0);
    expect(pointsEarned(idr(-50_000))).toBe(0);
  });
});

describe('redemptionValue and pointsForValue', () => {
  it('round trips at the step', () => {
    expect(redemptionValue(500)).toEqual(idr(50_000));
    expect(pointsForValue(50_000)).toBe(500);
  });

  it('rounds a value down to a redeemable step rather than up', () => {
    // Rp54.900 is 549 points. Handing out 600 would let a customer spend
    // points they do not have.
    expect(pointsForValue(54_900)).toBe(500);
  });
});

describe('maxRedeemable', () => {
  it('is capped by the share of the cart, not just the balance', () => {
    // 10.000 points is Rp1.000.000 of value, but half of a Rp400.000 cart is
    // Rp200.000, which is 2.000 points.
    expect(maxRedeemable(10_000, idr(400_000))).toBe(2_000);
  });

  it('is capped by the balance when the balance is the smaller limit', () => {
    expect(maxRedeemable(700, idr(400_000))).toBe(700);
  });

  it('rounds the balance down to a whole step', () => {
    expect(maxRedeemable(749, idr(400_000))).toBe(700);
  });

  it('returns zero rather than an unusable amount below the minimum', () => {
    expect(maxRedeemable(400, idr(400_000))).toBe(0);
    // A small cart can refuse redemption even with a large balance.
    expect(maxRedeemable(10_000, idr(50_000))).toBe(0);
  });

  it('lets a full-share programme spend the whole cart', () => {
    const rules = { ...DEFAULT_RULES, maxShareOfSubtotal: 1 };
    expect(maxRedeemable(10_000, idr(400_000), rules)).toBe(4_000);
  });
});

describe('checkRedeem', () => {
  it('accepts a redemption inside every limit', () => {
    expect(checkRedeem(1_000, 2_000, idr(400_000))).toEqual({ ok: true });
  });

  it('names the limit that refused, so the UI can say which one', () => {
    expect(checkRedeem(400, 5_000, idr(400_000))).toEqual({
      ok: false,
      reason: 'below_minimum',
    });
    expect(checkRedeem(550, 5_000, idr(400_000))).toEqual({ ok: false, reason: 'not_a_step' });
    expect(checkRedeem(1_000, 600, idr(400_000))).toEqual({
      ok: false,
      reason: 'exceeds_balance',
    });
    expect(checkRedeem(3_000, 5_000, idr(400_000))).toEqual({
      ok: false,
      reason: 'exceeds_cart_share',
    });
    expect(checkRedeem(1_000, 5_000, idr(0))).toEqual({ ok: false, reason: 'empty_cart' });
  });

  it('agrees with maxRedeemable at the boundary', () => {
    const balance = 10_000;
    const subtotal = idr(400_000);
    const max = maxRedeemable(balance, subtotal);
    expect(checkRedeem(max, balance, subtotal).ok).toBe(true);
    expect(checkRedeem(max + DEFAULT_RULES.redeemStep, balance, subtotal).ok).toBe(false);
  });
});

describe('expiresAt', () => {
  it('lands on the same date twelve months later', () => {
    expect(expiresAt(new Date('2026-03-15T00:00:00.000Z')).toISOString()).toBe(
      '2027-03-15T00:00:00.000Z',
    );
  });

  it('clamps rather than overflowing into the next month', () => {
    // Without the clamp, 29 Feb + 12 months is 1 March, which quietly shortens
    // the programme by a day for every order placed on a leap day.
    expect(expiresAt(new Date('2028-02-29T00:00:00.000Z')).toISOString()).toBe(
      '2029-02-28T00:00:00.000Z',
    );
  });

  it('survives a month-length mismatch at the end of a long month', () => {
    expect(
      expiresAt(new Date('2026-08-31T00:00:00.000Z'), {
        ...DEFAULT_RULES,
        expiryMonths: 6,
      }).toISOString(),
    ).toBe('2027-02-28T00:00:00.000Z');
  });
});
