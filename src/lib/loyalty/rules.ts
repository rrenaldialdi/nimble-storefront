import type { Money } from '@/lib/shopify/types';

/**
 * The points programme, as arithmetic.
 *
 * Everything here is pure and has no idea Shopify exists. That is on purpose:
 * the balance a customer sees, the discount a cart applies and the figure in
 * the client brief all have to agree, and the only way to guarantee that is for
 * them to come from one function rather than three places that each round
 * slightly differently.
 *
 * The numbers below are a starting position, not the client's decision. They
 * live in one object so changing the programme is one edit and one test run,
 * and `effectiveRate` exists so nobody has to do the multiplication in their
 * head to find out what the programme actually costs.
 */

export interface LoyaltyRules {
  /** Points earned per rupiah of merchandise subtotal. */
  pointsPerRupiah: number;
  /** Rupiah of discount each redeemed point is worth. */
  rupiahPerPoint: number;
  /** Below this, redemption is refused — it keeps single-digit codes out of Shopify. */
  minimumRedeem: number;
  /** Redemption is rounded down to a multiple of this. */
  redeemStep: number;
  /** Points die this many months after the order that earned them. */
  expiryMonths: number;
  /**
   * Ceiling on how much of one cart points may pay for.
   *
   * Without it a large balance takes an order to zero, and an order worth
   * nothing still costs the client picking, packing and a courier. Set it to 1
   * to allow a fully paid-by-points order.
   */
  maxShareOfSubtotal: number;
}

export const DEFAULT_RULES: LoyaltyRules = {
  pointsPerRupiah: 1 / 1000, // 1 point per Rp1.000 spent
  rupiahPerPoint: 100, // 100 points = Rp10.000
  minimumRedeem: 500,
  redeemStep: 100,
  expiryMonths: 12,
  maxShareOfSubtotal: 0.5,
};

/**
 * What fraction of spend the programme gives back, as a decimal.
 *
 * Under the defaults this is 0.1 — ten percent — which is high for apparel.
 * It is computed rather than written down so that changing either side of the
 * ratio cannot leave a stale number in the docs or on screen.
 */
export function effectiveRate(rules: LoyaltyRules = DEFAULT_RULES): number {
  return rules.pointsPerRupiah * rules.rupiahPerPoint;
}

/** Points an order earns. Rounded down: the customer is never credited a part point. */
export function pointsEarned(subtotal: Money, rules: LoyaltyRules = DEFAULT_RULES): number {
  if (subtotal.amount <= 0) return 0;
  return Math.floor(subtotal.amount * rules.pointsPerRupiah);
}

export function redemptionValue(
  points: number,
  rules: LoyaltyRules = DEFAULT_RULES,
  currencyCode = 'IDR',
): Money {
  return { amount: Math.max(0, Math.floor(points)) * rules.rupiahPerPoint, currencyCode };
}

/** The inverse, rounded down to a redeemable step. */
export function pointsForValue(amount: number, rules: LoyaltyRules = DEFAULT_RULES): number {
  const raw = Math.floor(amount / rules.rupiahPerPoint);
  return raw - (raw % rules.redeemStep);
}

/**
 * The most a customer may put against this cart: capped by their balance, by
 * the share ceiling, and rounded down to a whole step.
 */
export function maxRedeemable(
  balance: number,
  subtotal: Money,
  rules: LoyaltyRules = DEFAULT_RULES,
): number {
  const byCart = pointsForValue(subtotal.amount * rules.maxShareOfSubtotal, rules);
  const byBalance = balance - (balance % rules.redeemStep);
  const capped = Math.min(byCart, byBalance);
  return capped >= rules.minimumRedeem ? capped : 0;
}

export type RedeemRefusal =
  | 'below_minimum'
  | 'not_a_step'
  | 'exceeds_balance'
  | 'exceeds_cart_share'
  | 'empty_cart';

/**
 * Whether a specific redemption is allowed, and if not, which rule refused it.
 *
 * It returns the reason rather than a boolean so the UI can say which limit was
 * hit. "Not enough points" and "more than half this order" are different
 * problems and a customer can only act on one of them.
 */
export function checkRedeem(
  points: number,
  balance: number,
  subtotal: Money,
  rules: LoyaltyRules = DEFAULT_RULES,
): { ok: true } | { ok: false; reason: RedeemRefusal } {
  if (subtotal.amount <= 0) return { ok: false, reason: 'empty_cart' };
  if (points < rules.minimumRedeem) return { ok: false, reason: 'below_minimum' };
  if (points % rules.redeemStep !== 0) return { ok: false, reason: 'not_a_step' };
  if (points > balance) return { ok: false, reason: 'exceeds_balance' };
  if (points * rules.rupiahPerPoint > subtotal.amount * rules.maxShareOfSubtotal) {
    return { ok: false, reason: 'exceeds_cart_share' };
  }
  return { ok: true };
}

/**
 * When points earned at `earnedAt` expire.
 *
 * Month arithmetic, not 365 days: a customer told "12 months" expects the same
 * date next year, and day counting quietly moves it by one on a leap year.
 */
export function expiresAt(earnedAt: Date, rules: LoyaltyRules = DEFAULT_RULES): Date {
  const out = new Date(earnedAt.getTime());
  const day = out.getUTCDate();
  out.setUTCMonth(out.getUTCMonth() + rules.expiryMonths);
  // Jan 31 + 1 month lands on Mar 3 in JS. Clamp back to the end of the month.
  if (out.getUTCDate() !== day) out.setUTCDate(0);
  return out;
}
