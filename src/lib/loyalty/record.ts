import 'server-only';

import { cookies } from 'next/headers';

import { seal, unseal } from '@/lib/account/session';

/**
 * What a cart's discount code was bought with.
 *
 * Shopify stores the code and the money it takes off; it has no idea the code
 * came from 500 points. This cookie is the missing link, and it is the reason
 * the cart can say "500 points applied" rather than just showing a code the
 * customer never typed.
 *
 * Sealed rather than plain, so the points figure cannot be edited in devtools
 * into a larger discount than was actually minted. Even then it is only a
 * display value — the real ceiling is the amount baked into the Shopify
 * discount, which this app cannot change from the browser.
 *
 * This is a stand-in for the points datastore described in docs/LOYALTY.md,
 * not a replacement for one: a cookie is per-browser, so a customer who
 * redeems on their phone and opens the cart on a laptop sees the discount but
 * not the sentence explaining it.
 */

const COOKIE = 'nimble_points';
/** Matches the discount code's own two-hour life. */
const MAX_AGE = 2 * 60 * 60;

export interface Redemption {
  code: string;
  points: number;
  /** Which cart it was applied to, so a new cart does not inherit it. */
  cartId: string;
}

export async function readRedemption(): Promise<Redemption | null> {
  const jar = await cookies();
  return unseal<Redemption>(jar.get(COOKIE)?.value);
}

export async function writeRedemption(redemption: Redemption): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, seal(redemption), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function clearRedemption(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}
