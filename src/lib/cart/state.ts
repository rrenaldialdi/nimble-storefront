import 'server-only';

import { cookies } from 'next/headers';
import { z } from 'zod';

import { EMPTY_FIXTURE_CART, type FixtureCartState } from '@/lib/shopify/cart';

/**
 * Cart cookies.
 *
 * Lifted out of the server actions so that the loyalty actions can read and
 * write the same cart without importing a `'use server'` module — which can
 * only export async functions, and so cannot share a constant or a schema.
 *
 * The identifiers here are not secrets. A cart id reaches an unpaid cart and
 * nothing else. httpOnly is still set, because there is no reason for a script
 * to read them and injected scripts are the threat this costs nothing to blunt.
 */

export const LIVE_COOKIE = 'nimble_cart_id';
export const FIXTURE_COOKIE = 'nimble_cart_fixture';
/** Shopify expires carts around 10 days; two weeks covers it with room. */
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 14;

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: COOKIE_MAX_AGE,
};

const fixtureStateSchema = z.object({
  lines: z
    .array(z.object({ variantId: z.string().max(200), quantity: z.number().int().min(1).max(99) }))
    .max(50),
  redeemedPoints: z.number().int().min(0).max(1_000_000).optional(),
});

export async function readFixtureState(): Promise<FixtureCartState> {
  const store = await cookies();
  const raw = store.get(FIXTURE_COOKIE)?.value;
  if (!raw) return EMPTY_FIXTURE_CART;
  try {
    const parsed = fixtureStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY_FIXTURE_CART;
  } catch {
    // A corrupted cookie is an empty cart, never a crash.
    return EMPTY_FIXTURE_CART;
  }
}

export async function writeFixtureState(state: FixtureCartState): Promise<void> {
  const store = await cookies();
  store.set(FIXTURE_COOKIE, JSON.stringify(state), cookieOptions);
}

export async function readCartId(): Promise<string | null> {
  const store = await cookies();
  return store.get(LIVE_COOKIE)?.value ?? null;
}

export async function writeCartId(id: string): Promise<void> {
  const store = await cookies();
  store.set(LIVE_COOKIE, id, cookieOptions);
}
