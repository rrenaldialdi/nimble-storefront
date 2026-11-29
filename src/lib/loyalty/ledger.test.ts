import { describe, expect, it, vi } from 'vitest';

import { balanceFrom, type PointsEntry } from './ledger';
import { DEFAULT_RULES } from './rules';

let seq = 0;
function entry(
  kind: PointsEntry['kind'],
  points: number,
  occurredAt: string,
  orderNumber: string | null = null,
): PointsEntry {
  seq += 1;
  return { id: `e${String(seq).padStart(3, '0')}`, kind, points, occurredAt, orderNumber, note: null };
}

const NOW = new Date('2026-11-29T00:00:00.000Z');

describe('balanceFrom', () => {
  it('is zero on an empty ledger rather than undefined', () => {
    expect(balanceFrom([], NOW)).toEqual({
      available: 0,
      lifetimeEarned: 0,
      lifetimeRedeemed: 0,
      expired: 0,
      expiring: null,
    });
  });

  it('adds what was earned and subtracts what was spent', () => {
    const balance = balanceFrom(
      [
        entry('earned', 500, '2026-10-01T00:00:00.000Z', '1001'),
        entry('earned', 300, '2026-10-20T00:00:00.000Z', '1002'),
        entry('redeemed', -600, '2026-11-01T00:00:00.000Z', '1003'),
      ],
      NOW,
    );
    expect(balance.available).toBe(200);
    expect(balance.lifetimeEarned).toBe(800);
    expect(balance.lifetimeRedeemed).toBe(600);
  });

  it('spends the oldest lot first, so the lot nearest expiry is used up', () => {
    // 500 earned a year ago expires in days; 500 earned last month does not.
    // Spending 500 now must take the old lot, leaving a balance that survives.
    const balance = balanceFrom(
      [
        entry('earned', 500, '2025-12-05T00:00:00.000Z', '900'),
        entry('earned', 500, '2026-10-01T00:00:00.000Z', '1001'),
        entry('redeemed', -500, '2026-10-05T00:00:00.000Z', '1002'),
      ],
      NOW,
    );
    expect(balance.available).toBe(500);
    expect(balance.expired).toBe(0);
  });

  it('expires a lot twelve months after it was earned', () => {
    const balance = balanceFrom([entry('earned', 500, '2025-06-01T00:00:00.000Z', '800')], NOW);
    expect(balance.available).toBe(0);
    expect(balance.expired).toBe(500);
    expect(balance.lifetimeEarned).toBe(500);
  });

  it('will not let a redemption reach a lot that had already expired', () => {
    // The 500 died in June 2026. The November redemption has nothing to take,
    // so it must not quietly eat the lot earned in October instead.
    const balance = balanceFrom(
      [
        entry('earned', 500, '2025-06-01T00:00:00.000Z', '800'),
        entry('earned', 400, '2026-10-01T00:00:00.000Z', '1001'),
        entry('redeemed', -500, '2026-11-01T00:00:00.000Z', '1002'),
      ],
      NOW,
    );
    expect(balance.expired).toBe(500);
    // 400 earned, 400 of the 500 taken from it, 100 unmet and dropped.
    expect(balance.available).toBe(0);
  });

  it('never reports a negative balance when the ledger over-debits', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const balance = balanceFrom(
      [
        entry('earned', 100, '2026-10-01T00:00:00.000Z', '1001'),
        entry('redeemed', -500, '2026-10-02T00:00:00.000Z', '1002'),
      ],
      NOW,
    );
    expect(balance.available).toBe(0);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('sorts entries it was handed out of order', () => {
    const inOrder = balanceFrom(
      [
        entry('earned', 500, '2026-10-01T00:00:00.000Z'),
        entry('redeemed', -200, '2026-10-05T00:00:00.000Z'),
      ],
      NOW,
    );
    const shuffled = balanceFrom(
      [
        entry('redeemed', -200, '2026-10-05T00:00:00.000Z'),
        entry('earned', 500, '2026-10-01T00:00:00.000Z'),
      ],
      NOW,
    );
    expect(shuffled.available).toBe(inOrder.available);
  });

  it('warns about a lot inside the window and stays quiet outside it', () => {
    // Earned 2025-12-20, so it dies 2026-12-20 — three weeks out.
    const soon = balanceFrom([entry('earned', 250, '2025-12-20T00:00:00.000Z')], NOW);
    expect(soon.expiring).toEqual({ points: 250, at: '2026-12-20T00:00:00.000Z' });

    const later = balanceFrom([entry('earned', 250, '2026-06-20T00:00:00.000Z')], NOW);
    expect(later.expiring).toBeNull();
  });

  it('totals every lot dying on the same day, not just the first', () => {
    const balance = balanceFrom(
      [
        entry('earned', 100, '2025-12-20T00:00:00.000Z', '900'),
        entry('earned', 150, '2025-12-20T00:00:00.000Z', '901'),
      ],
      NOW,
    );
    expect(balance.expiring?.points).toBe(250);
  });

  it('treats a credit adjustment as a fresh lot and a debit as a correction', () => {
    const balance = balanceFrom(
      [
        entry('earned', 500, '2026-10-01T00:00:00.000Z', '1001'),
        entry('adjusted', -500, '2026-10-02T00:00:00.000Z', '1001'),
        entry('adjusted', 200, '2026-10-03T00:00:00.000Z'),
      ],
      NOW,
    );
    expect(balance.available).toBe(200);
    // A clawback after a refund is not the customer spending anything.
    expect(balance.lifetimeRedeemed).toBe(0);
  });

  it('ignores an entry with an unparseable date instead of throwing', () => {
    const balance = balanceFrom(
      [
        entry('earned', 500, '2026-10-01T00:00:00.000Z'),
        entry('earned', 100, 'not a date'),
      ],
      NOW,
    );
    expect(balance.available).toBe(500);
  });

  it('honours a shortened expiry window', () => {
    const rules = { ...DEFAULT_RULES, expiryMonths: 3 };
    const balance = balanceFrom(
      [entry('earned', 500, '2026-06-01T00:00:00.000Z')],
      NOW,
      rules,
    );
    expect(balance.available).toBe(0);
    expect(balance.expired).toBe(500);
  });
});
