import type { Schedule } from './types';

/**
 * Scheduling.
 *
 * Pure, and separate from the fetching, because this is the part that decides
 * whether a customer sees a sale that ended on Sunday. It is worth testing on
 * its own, and it has to behave identically whether the content came from
 * Shopify or from a fixture.
 */

/** Whether a scheduled item is live at `now`. Unparseable dates are ignored. */
export function isLive(schedule: Schedule, now: Date = new Date()): boolean {
  const at = now.getTime();

  if (schedule.startsAt) {
    const starts = Date.parse(schedule.startsAt);
    // A bad start date must not hide content forever; a bad end date must not
    // keep a finished promo up. Both fall back to "no constraint".
    if (Number.isFinite(starts) && at < starts) return false;
  }

  if (schedule.endsAt) {
    const ends = Date.parse(schedule.endsAt);
    if (Number.isFinite(ends) && at >= ends) return false;
  }

  return true;
}

export function live<T extends Schedule>(items: T[], now: Date = new Date()): T[] {
  return items.filter((item) => isLive(item, now));
}

/**
 * The first live item, or null.
 *
 * The announcement bar is one strip, so when two overlapping promos are both
 * scheduled, something has to choose. It takes the one that started most
 * recently, which is what a merchandiser means by scheduling a second promo on
 * top of a running one.
 */
export function current<T extends Schedule>(items: T[], now: Date = new Date()): T | null {
  const candidates = live(items, now);
  if (candidates.length === 0) return null;
  return candidates.reduce((best, item) => {
    const a = item.startsAt ? Date.parse(item.startsAt) : Number.NEGATIVE_INFINITY;
    const b = best.startsAt ? Date.parse(best.startsAt) : Number.NEGATIVE_INFINITY;
    return (Number.isFinite(a) ? a : Number.NEGATIVE_INFINITY) >
      (Number.isFinite(b) ? b : Number.NEGATIVE_INFINITY)
      ? item
      : best;
  });
}
