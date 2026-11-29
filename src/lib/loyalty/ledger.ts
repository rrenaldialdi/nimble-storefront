import { DEFAULT_RULES, expiresAt, type LoyaltyRules } from './rules';

/**
 * The points ledger.
 *
 * A balance is not a number the app stores and edits. It is the result of
 * replaying every entry, which means a wrong balance can always be traced to
 * the entry that caused it, and a customer asking "where did my points go" gets
 * an answer instead of an apology.
 *
 * Points are held in lots, and redemption spends the oldest lot first. Any
 * other order would be worse for the customer: the oldest lot is the one
 * closest to expiring, and spending a newer one first throws the older one away.
 */

export type EntryKind = 'earned' | 'redeemed' | 'adjusted';

export interface PointsEntry {
  id: string;
  kind: EntryKind;
  /** Positive for earned and for a credit adjustment; negative for redeemed. */
  points: number;
  /** ISO 8601. */
  occurredAt: string;
  /** The order that earned or spent them, when there is one. */
  orderNumber: string | null;
  note: string | null;
}

export interface PointsBalance {
  /** Spendable right now. */
  available: number;
  /** Everything ever credited, expiry and spending ignored. */
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  /** Already dead. Shown so a drop in the balance is explainable. */
  expired: number;
  /** The next lot to die, when one dies inside the warning window. */
  expiring: { points: number; at: string } | null;
}

interface Lot {
  remaining: number;
  expires: number;
}

/** How far ahead the balance warns about a lot about to expire. */
export const EXPIRY_WARNING_DAYS = 60;

const DAY_MS = 86_400_000;

/**
 * Replays the ledger to a balance as of `now`.
 *
 * Entries may arrive in any order; they are sorted here rather than trusted,
 * because a ledger assembled from a webhook stream and a backfill will not be
 * in order and an out-of-order redemption would spend a lot that did not exist
 * yet.
 */
export function balanceFrom(
  entries: PointsEntry[],
  now: Date = new Date(),
  rules: LoyaltyRules = DEFAULT_RULES,
): PointsBalance {
  const sorted = [...entries].sort(
    (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt) || a.id.localeCompare(b.id),
  );

  const lots: Lot[] = [];
  let lifetimeEarned = 0;
  let lifetimeRedeemed = 0;
  let expired = 0;
  const nowMs = now.getTime();

  /** Kills lots that had expired by `at`, counting what was lost. */
  const expireThrough = (at: number) => {
    for (const lot of lots) {
      if (lot.remaining > 0 && lot.expires <= at) {
        expired += lot.remaining;
        lot.remaining = 0;
      }
    }
  };

  for (const entry of sorted) {
    const at = Date.parse(entry.occurredAt);
    if (!Number.isFinite(at)) continue;
    expireThrough(at);

    if (entry.points > 0) {
      lifetimeEarned += entry.points;
      lots.push({
        remaining: entry.points,
        // An adjustment is a correction, not a purchase, so it inherits the
        // same clock as anything else credited on that day.
        expires: expiresAt(new Date(at), rules).getTime(),
      });
      continue;
    }

    let owed = -entry.points;
    if (entry.kind === 'redeemed') lifetimeRedeemed += owed;
    for (const lot of lots) {
      if (owed === 0) break;
      const taken = Math.min(lot.remaining, owed);
      lot.remaining -= taken;
      owed -= taken;
    }
    // A debit larger than the balance is a data problem upstream, not something
    // to paper over with a negative balance. It is dropped and logged.
    if (owed > 0) {
      console.warn('[loyalty] ledger entry debits more than the balance held', {
        id: entry.id,
        short: owed,
      });
    }
  }

  expireThrough(nowMs);

  const live = lots.filter((lot) => lot.remaining > 0);
  const available = live.reduce((sum, lot) => sum + lot.remaining, 0);

  const horizon = nowMs + EXPIRY_WARNING_DAYS * DAY_MS;
  const soonest = live
    .filter((lot) => lot.expires <= horizon)
    .sort((a, b) => a.expires - b.expires)[0];

  return {
    available,
    lifetimeEarned,
    lifetimeRedeemed,
    expired,
    expiring: soonest
      ? {
          // Everything dying on that same day, not just the first lot.
          points: live
            .filter((lot) => lot.expires === soonest.expires)
            .reduce((sum, lot) => sum + lot.remaining, 0),
          at: new Date(soonest.expires).toISOString(),
        }
      : null,
  };
}
