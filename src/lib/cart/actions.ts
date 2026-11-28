'use server';

import { cookies } from 'next/headers';
import { z } from 'zod';

import { hasLiveStore } from '@/lib/env';
import {
  addCartLines,
  applyFixtureAdd,
  applyFixtureUpdate,
  buildFixtureCart,
  createCart,
  EMPTY_FIXTURE_CART,
  getCartById,
  removeCartLines,
  updateCartLines,
  type FixtureCartState,
} from '@/lib/shopify/cart';
import type { Cart } from '@/lib/shopify/types';

/**
 * Cart server actions.
 *
 * Server Actions are public HTTP endpoints. Anyone can call them with any
 * payload, so every input is validated here rather than trusted because a
 * component sent it.
 *
 * The cart identifier lives in an httpOnly cookie. It is not a secret — a cart
 * ID only reaches an unpaid cart — but httpOnly keeps it away from any script
 * that gets injected, and the same cookie carries the fixture cart when no
 * store is configured.
 */

const LIVE_COOKIE = 'nimble_cart_id';
const FIXTURE_COOKIE = 'nimble_cart_fixture';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 14; // Shopify expires carts around 10 days.

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: COOKIE_MAX_AGE,
};

/** Shopify global IDs only. Stops an arbitrary string reaching the API. */
const variantIdSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^gid:\/\/shopify\/ProductVariant\/[A-Za-z0-9_-]+$/, 'Not a variant id');

const quantitySchema = z.number().int().min(1).max(99);
const lineIdSchema = z.string().min(1).max(200);

const fixtureStateSchema = z.object({
  lines: z
    .array(z.object({ variantId: z.string().max(200), quantity: z.number().int().min(1).max(99) }))
    .max(50),
});

export interface CartActionResult {
  ok: boolean;
  cart: Cart | null;
  /** A short code the UI maps to copy. Never an upstream error body. */
  message?: string;
}

async function readFixtureState(): Promise<FixtureCartState> {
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

async function writeFixtureState(state: FixtureCartState): Promise<void> {
  const store = await cookies();
  store.set(FIXTURE_COOKIE, JSON.stringify(state), cookieOptions);
}

export async function getCart(): Promise<Cart | null> {
  if (!hasLiveStore()) {
    return buildFixtureCart(await readFixtureState());
  }

  const store = await cookies();
  const cartId = store.get(LIVE_COOKIE)?.value;
  if (!cartId) return null;

  try {
    return await getCartById(cartId);
  } catch {
    // An expired or unreachable cart renders as empty, not as an error page.
    return null;
  }
}

export async function addToCart(variantId: string, quantity = 1): Promise<CartActionResult> {
  const parsedQuantity = quantitySchema.safeParse(quantity);
  if (!parsedQuantity.success) {
    return { ok: false, cart: null, message: 'invalid_quantity' };
  }

  if (!hasLiveStore()) {
    const next = applyFixtureAdd(await readFixtureState(), variantId, parsedQuantity.data);
    await writeFixtureState(next);
    return { ok: true, cart: buildFixtureCart(next) };
  }

  const parsedVariant = variantIdSchema.safeParse(variantId);
  if (!parsedVariant.success) {
    return { ok: false, cart: null, message: 'invalid_variant' };
  }

  const store = await cookies();
  const cartId = store.get(LIVE_COOKIE)?.value;
  const line = { merchandiseId: parsedVariant.data, quantity: parsedQuantity.data };

  try {
    const result = cartId ? await addCartLines(cartId, [line]) : await createCart([line]);

    // userErrors arrives with HTTP 200. This is the branch most implementations miss.
    if (result.userErrors.length > 0 || !result.cart) {
      // A stale cart id is recoverable: start a fresh cart rather than failing.
      if (cartId) {
        const retry = await createCart([line]);
        if (retry.cart) {
          store.set(LIVE_COOKIE, retry.cart.id, cookieOptions);
          return { ok: true, cart: retry.cart };
        }
      }
      return { ok: false, cart: null, message: 'unavailable' };
    }

    store.set(LIVE_COOKIE, result.cart.id, cookieOptions);
    return { ok: true, cart: result.cart };
  } catch {
    return { ok: false, cart: null, message: 'network' };
  }
}

export async function updateCartLine(lineId: string, quantity: number): Promise<CartActionResult> {
  const parsedLine = lineIdSchema.safeParse(lineId);
  const parsedQuantity = z.number().int().min(0).max(99).safeParse(quantity);
  if (!parsedLine.success || !parsedQuantity.success) {
    return { ok: false, cart: null, message: 'invalid_input' };
  }

  if (!hasLiveStore()) {
    const next = applyFixtureUpdate(await readFixtureState(), parsedLine.data, parsedQuantity.data);
    await writeFixtureState(next);
    return { ok: true, cart: buildFixtureCart(next) };
  }

  const store = await cookies();
  const cartId = store.get(LIVE_COOKIE)?.value;
  if (!cartId) return { ok: false, cart: null, message: 'no_cart' };

  try {
    const result =
      parsedQuantity.data === 0
        ? await removeCartLines(cartId, [parsedLine.data])
        : await updateCartLines(cartId, [{ id: parsedLine.data, quantity: parsedQuantity.data }]);

    if (result.userErrors.length > 0 || !result.cart) {
      return { ok: false, cart: null, message: 'unavailable' };
    }
    return { ok: true, cart: result.cart };
  } catch {
    return { ok: false, cart: null, message: 'network' };
  }
}

export async function removeCartLine(lineId: string): Promise<CartActionResult> {
  return updateCartLine(lineId, 0);
}
