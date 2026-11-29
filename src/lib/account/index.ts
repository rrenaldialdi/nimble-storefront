import 'server-only';

import { balanceFrom, type PointsBalance, type PointsEntry } from '@/lib/loyalty/ledger';
import { customerFetch } from './client';
import { DEMO_CUSTOMER, DEMO_ORDERS } from './fixtures';
import { normalizeCustomer, normalizeOrder } from './normalize';
import { hasCustomerAccounts } from './oauth';
import { GET_CUSTOMER, LIST_ORDERS } from './queries';
import { readSession } from './session';
import { demoSnapshot, derivedSnapshot, type PointsSnapshot } from './store';
import type { Customer, CustomerOrder } from './types';

/**
 * The account API.
 *
 * Same shape of contract as `lib/shopify` and `lib/content`: every function
 * answers whether or not a store is connected. Signed out returns null rather
 * than throwing, because "nobody is signed in" is the normal state of a
 * storefront, not an error.
 */

export type {
  Address,
  Customer,
  CustomerOrder,
  OrderLine,
  PaymentStatus,
  ShippingStatus,
} from './types';
export { hasCustomerAccounts } from './oauth';
export type { PointsSnapshot } from './store';

export async function getCustomer(): Promise<Customer | null> {
  const session = await readSession();
  if (!session) return null;
  if (session.kind === 'demo') return DEMO_CUSTOMER;

  try {
    const data = await customerFetch<{ customer: unknown }>({ session, query: GET_CUSTOMER });
    return data?.customer ? normalizeCustomer(data.customer) : null;
  } catch (error) {
    console.error('[account] could not load customer', error);
    return null;
  }
}

export async function listOrders(first = 20): Promise<CustomerOrder[]> {
  const session = await readSession();
  if (!session) return [];
  if (session.kind === 'demo') return DEMO_ORDERS;

  try {
    const data = await customerFetch<{ customer: { orders: { nodes: unknown[] } } | null }>({
      session,
      query: LIST_ORDERS,
      variables: { first: Math.min(first, 50) },
    });
    const nodes = data?.customer?.orders?.nodes ?? [];
    return nodes
      .map(normalizeOrder)
      .filter((order): order is CustomerOrder => order !== null);
  } catch (error) {
    console.error('[account] could not load orders', error);
    return [];
  }
}

export interface Points extends PointsSnapshot {
  balance: PointsBalance;
}

/**
 * The customer's points, with the ledger that produced them.
 *
 * `complete` travels with the balance rather than being looked up separately,
 * so a component cannot render the number without the caveat attached to it.
 */
export async function getPoints(now: Date = new Date()): Promise<Points | null> {
  const session = await readSession();
  if (!session) return null;

  const snapshot: PointsSnapshot =
    session.kind === 'demo' ? demoSnapshot() : derivedSnapshot(await listOrders(50));

  return { ...snapshot, balance: balanceFrom(snapshot.entries, now) };
}

/** Whether this deployment can sign anyone in for real, as opposed to a demo. */
export function canSignIn(): boolean {
  return hasCustomerAccounts();
}

export type { PointsEntry };
