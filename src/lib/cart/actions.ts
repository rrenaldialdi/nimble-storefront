'use server';

import { z } from 'zod';

import {
  readCartId,
  readFixtureState,
  writeCartId,
  writeFixtureState,
} from '@/lib/cart/state';
import { hasLiveStore } from '@/lib/env';
import {
  addCartLines,
  applyFixtureAdd,
  applyFixtureUpdate,
  buildFixtureCart,
  createCart,
  getCartById,
  removeCartLines,
  updateCartLines,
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

/** Shopify global IDs only. Stops an arbitrary string reaching the API. */
const variantIdSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^gid:\/\/shopify\/ProductVariant\/[A-Za-z0-9_-]+$/, 'Not a variant id');

const quantitySchema = z.number().int().min(1).max(99);
const lineIdSchema = z.string().min(1).max(200);

export interface CartActionResult {
  ok: boolean;
  cart: Cart | null;
  /** A short code the UI maps to copy. Never an upstream error body. */
  message?: string;
}

export async function getCart(): Promise<Cart | null> {
  if (!hasLiveStore()) {
    return buildFixtureCart(await readFixtureState());
  }

  const cartId = await readCartId();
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

  const cartId = await readCartId();
  const line = { merchandiseId: parsedVariant.data, quantity: parsedQuantity.data };

  try {
    const result = cartId ? await addCartLines(cartId, [line]) : await createCart([line]);

    // userErrors arrives with HTTP 200. This is the branch most implementations miss.
    if (result.userErrors.length > 0 || !result.cart) {
      // A stale cart id is recoverable: start a fresh cart rather than failing.
      if (cartId) {
        const retry = await createCart([line]);
        if (retry.cart) {
          await writeCartId(retry.cart.id);
          return { ok: true, cart: retry.cart };
        }
      }
      return { ok: false, cart: null, message: 'unavailable' };
    }

    await writeCartId(result.cart.id);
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

  const cartId = await readCartId();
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
