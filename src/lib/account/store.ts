import 'server-only';

import { pointsEarned } from '@/lib/loyalty/rules';
import type { PointsEntry } from '@/lib/loyalty/ledger';
import { demoLedger } from './fixtures';
import type { CustomerOrder } from './types';

/**
 * Where points live — and the honest answer about where they do not.
 *
 * Shopify has no points ledger. It knows what a customer ordered and it knows
 * a discount code was used; it does not know that 500 points became that code,
 * and it will not remember a balance for us. A real programme therefore needs
 * a datastore this app owns, or a loyalty app from the App Store that owns it.
 *
 * Until one exists, this module derives what it honestly can and is explicit
 * about the rest:
 *
 *   - EARNED is derivable. A paid order's subtotal times the rate is exactly
 *     what the customer should have been credited, and it recomputes correctly
 *     if the rate changes before launch.
 *   - REDEEMED is NOT derivable. A used discount code on an order does not say
 *     how many points bought it, and nothing in Shopify links the two.
 *
 * So the derived store returns a balance that is too high by whatever has been
 * spent. `complete` says which kind of store answered, and the UI says so on
 * screen rather than presenting a provisional number as a fact. Replacing this
 * with a real store is one implementation of `PointsStore`, nothing above it
 * changes. See docs/LOYALTY.md.
 */

export interface PointsSnapshot {
  entries: PointsEntry[];
  /**
   * False when redemptions are missing, which makes the balance an upper
   * bound rather than a balance.
   */
  complete: boolean;
}

export function demoSnapshot(): PointsSnapshot {
  return { entries: demoLedger(pointsEarned), complete: true };
}

export function derivedSnapshot(orders: CustomerOrder[]): PointsSnapshot {
  const entries: PointsEntry[] = orders
    .filter((order) => order.paymentStatus === 'paid')
    .map((order) => ({
      id: `earn-${order.id}`,
      kind: 'earned' as const,
      points: pointsEarned(order.subtotal),
      occurredAt: order.placedAt,
      orderNumber: order.name,
      note: null,
    }));

  return { entries, complete: false };
}
