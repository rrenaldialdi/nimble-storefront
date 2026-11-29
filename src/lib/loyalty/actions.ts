'use server';

import { z } from 'zod';

import { getPoints } from '@/lib/account';
import { readSession } from '@/lib/account/session';
import { getCart } from '@/lib/cart/actions';
import { readCartId, readFixtureState, writeFixtureState } from '@/lib/cart/state';
import { hasAdminAccess, hasLiveStore } from '@/lib/env';
import { buildFixtureCart } from '@/lib/shopify/cart';
import { storefrontFetch } from '@/lib/shopify/client';
import { UPDATE_CART_DISCOUNT_CODES } from '@/lib/shopify/mutations';
import { normalizeCart } from '@/lib/shopify/normalize';
import type { Cart } from '@/lib/shopify/types';
import { mintPointsDiscount } from './discount';
import { clearRedemption, readRedemption, writeRedemption } from './record';
import { checkRedeem, DEFAULT_RULES, redemptionValue, type RedeemRefusal } from './rules';

/**
 * Redeeming points, as a server action.
 *
 * Server Actions are public endpoints. The points figure arriving here is
 * attacker-controlled, so it is validated against the customer's own balance
 * and the cart's own subtotal on the server — never against anything the
 * browser said those were.
 *
 * The refusal reason is returned rather than a boolean, so the cart can say
 * which limit was hit. Three of the five refusals are things the customer can
 * fix in the next ten seconds, and "redemption failed" tells them none of it.
 */

export type RedeemResult =
  | { ok: true; cart: Cart | null; points: number }
  | { ok: false; reason: RedeemRefusal | 'signed_out' | 'no_cart' | 'unavailable' };

const pointsSchema = z.number().int().min(0).max(1_000_000);

export async function redeemPoints(points: number): Promise<RedeemResult> {
  const parsed = pointsSchema.safeParse(points);
  if (!parsed.success) return { ok: false, reason: 'unavailable' };

  const session = await readSession();
  if (!session) return { ok: false, reason: 'signed_out' };

  const [snapshot, cart] = await Promise.all([getPoints(), getCart()]);
  if (!snapshot) return { ok: false, reason: 'signed_out' };
  if (!cart || cart.lines.length === 0) return { ok: false, reason: 'empty_cart' };

  // Against the cart's merchandise subtotal, never its total: redeeming
  // against a total that already includes shipping would let points pay the
  // courier, which is not what the programme promises.
  const verdict = checkRedeem(parsed.data, snapshot.balance.available, cart.cost.subtotal);
  if (!verdict.ok) return { ok: false, reason: verdict.reason };

  const amount = redemptionValue(parsed.data);

  /* Showcase build: no store to mint a code on, so the redemption lives in
     the fixture cart and is recomputed on every change, exactly as a real
     discount allocation would be. */
  if (!hasLiveStore()) {
    const state = await readFixtureState();
    const next = { ...state, redeemedPoints: parsed.data };
    await writeFixtureState(next);
    return { ok: true, cart: buildFixtureCart(next), points: parsed.data };
  }

  if (!hasAdminAccess()) {
    // A live store with no Admin token cannot mint a code. Saying so beats
    // applying nothing and letting the customer believe it worked.
    console.error('[loyalty] redemption attempted without an Admin API token');
    return { ok: false, reason: 'unavailable' };
  }

  const cartId = await readCartId();
  if (!cartId) return { ok: false, reason: 'no_cart' };

  const customerId = session.kind === 'shopify' ? await customerIdFor() : null;
  if (!customerId) return { ok: false, reason: 'signed_out' };

  try {
    const minted = await mintPointsDiscount({ customerId, points: parsed.data, amount });

    const data = await storefrontFetch<{
      cartDiscountCodesUpdate: {
        cart: unknown | null;
        userErrors: { message: string }[];
      };
    }>({
      query: UPDATE_CART_DISCOUNT_CODES,
      variables: { cartId, discountCodes: [minted.code] },
      revalidate: false,
    });

    const payload = data.cartDiscountCodesUpdate;
    if (payload.userErrors.length > 0 || !payload.cart) {
      return { ok: false, reason: 'unavailable' };
    }

    const updated = normalizeCart(payload.cart);
    // Shopify accepted the mutation but may still have refused the code, in
    // which case there is no discount on the cart. Do not record a redemption
    // that did not happen.
    if (!updated.discount) return { ok: false, reason: 'unavailable' };

    await writeRedemption({ code: minted.code, points: parsed.data, cartId });
    return {
      ok: true,
      cart: { ...updated, discount: { ...updated.discount, points: parsed.data } },
      points: parsed.data,
    };
  } catch (error) {
    console.error('[loyalty] redemption failed', error);
    return { ok: false, reason: 'unavailable' };
  }
}

export async function clearPoints(): Promise<RedeemResult> {
  if (!hasLiveStore()) {
    const state = await readFixtureState();
    const next = { ...state, redeemedPoints: 0 };
    await writeFixtureState(next);
    return { ok: true, cart: buildFixtureCart(next), points: 0 };
  }

  const cartId = await readCartId();
  if (!cartId) return { ok: false, reason: 'no_cart' };

  try {
    const data = await storefrontFetch<{
      cartDiscountCodesUpdate: { cart: unknown | null; userErrors: { message: string }[] };
    }>({
      query: UPDATE_CART_DISCOUNT_CODES,
      // An empty array is how Shopify clears codes; there is no remove mutation.
      variables: { cartId, discountCodes: [] },
      revalidate: false,
    });

    await clearRedemption();
    const cart = data.cartDiscountCodesUpdate.cart;
    return { ok: true, cart: cart ? normalizeCart(cart) : null, points: 0 };
  } catch (error) {
    console.error('[loyalty] could not clear the redemption', error);
    return { ok: false, reason: 'unavailable' };
  }
}

/**
 * The cart as the drawer needs it: Shopify's cart, with the points figure
 * folded back in from this app's own record.
 */
export async function getCartWithPoints(): Promise<Cart | null> {
  const cart = await getCart();
  if (!cart?.discount || !hasLiveStore()) return cart;

  const record = await readRedemption();
  if (!record || record.code !== cart.discount.code) return cart;

  return { ...cart, discount: { ...cart.discount, points: record.points } };
}

/** How many points this customer may put against the cart they have now. */
export async function redeemableNow(): Promise<{
  balance: number;
  max: number;
  minimum: number;
  step: number;
} | null> {
  const [snapshot, cart] = await Promise.all([getPoints(), getCart()]);
  if (!snapshot || !cart) return null;

  const { maxRedeemable } = await import('./rules');
  return {
    balance: snapshot.balance.available,
    max: maxRedeemable(snapshot.balance.available, cart.cost.subtotal),
    minimum: DEFAULT_RULES.minimumRedeem,
    step: DEFAULT_RULES.redeemStep,
  };
}

/** The signed-in customer's Shopify id, for binding the discount code to them. */
async function customerIdFor(): Promise<string | null> {
  const { getCustomer } = await import('@/lib/account');
  const customer = await getCustomer();
  return customer?.id ?? null;
}
