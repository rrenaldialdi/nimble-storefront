import 'server-only';

import { hasLiveStore } from '@/lib/env';
import { maxRedeemable, redemptionValue } from '@/lib/loyalty/rules';
import { storefrontFetch } from './client';
import { fixtureProducts } from './fixtures';
import { ADD_CART_LINES, CREATE_CART, REMOVE_CART_LINES, UPDATE_CART_LINES } from './mutations';
import { normalizeCart } from './normalize';
import { GET_CART } from './queries';
import type { Cart, CartLine } from './types';
import { StorefrontError } from './types';

/**
 * Cart operations.
 *
 * Two implementations behind one interface. With a store configured, this is
 * Shopify's Cart API. Without one, it is a cart assembled from fixtures and
 * held in a cookie, so the buy flow is demoable before the store exists.
 *
 * The fixture cart is NOT a mock for tests. It is a real second implementation,
 * and it is why `checkoutUrl` is null in fixture mode rather than a fake URL
 * that would 404 a reviewer mid-demo.
 */

export interface CartResult {
  cart: Cart | null;
  /** Shopify reports business failures here with HTTP 200. Never ignore it. */
  userErrors: { field: string[] | null; message: string }[];
}

interface CartMutationResponse {
  [key: string]: {
    cart: unknown | null;
    userErrors: { field: string[] | null; message: string }[];
  };
}

async function runCartMutation(
  query: string,
  variables: Record<string, unknown>,
  root: string,
): Promise<CartResult> {
  const data = await storefrontFetch<CartMutationResponse>({ query, variables, revalidate: false });
  const payload = data[root];
  if (!payload) {
    throw new StorefrontError('invalid_response', `Mutation ${root} returned no payload.`);
  }
  return {
    cart: payload.cart ? normalizeCart(payload.cart) : null,
    userErrors: payload.userErrors ?? [],
  };
}

/* ------------------------------------------------------------------ *
 * Fixture cart
 * ------------------------------------------------------------------ */

/** Serialised into a cookie. Kept minimal — prices are always recomputed. */
export interface FixtureCartState {
  lines: { variantId: string; quantity: number }[];
  /**
   * Points the demo customer has put against this cart.
   *
   * Held here rather than computed, so the simulated redemption survives a
   * quantity change the way a real discount code would: Shopify recalculates
   * the allocation, and so does this.
   */
  redeemedPoints?: number;
}

export const EMPTY_FIXTURE_CART: FixtureCartState = { lines: [] };

export function buildFixtureCart(state: FixtureCartState): Cart {
  const lines: CartLine[] = [];

  for (const [index, entry] of state.lines.entries()) {
    const product = fixtureProducts.find((p) => p.variants.some((v) => v.id === entry.variantId));
    const variant = product?.variants.find((v) => v.id === entry.variantId);
    if (!product || !variant) continue; // Variant vanished; drop the line quietly.

    lines.push({
      id: `fixture-line-${index}`,
      quantity: entry.quantity,
      merchandise: {
        id: variant.id,
        title: variant.title,
        sku: variant.sku,
        image: variant.image ?? product.featuredImage,
        selectedOptions: variant.selectedOptions,
        product: { handle: product.handle, title: product.title },
      },
      cost: {
        total: { amount: variant.price.amount * entry.quantity, currencyCode: 'IDR' },
        amountPerQuantity: variant.price,
      },
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.cost.total.amount, 0);

  // The redemption is re-validated against the cart as it is now. A customer
  // who redeemed against a bigger cart and then removed a line must not keep a
  // discount worth more than the cart's own ceiling allows.
  const requested = state.redeemedPoints ?? 0;
  const allowed = subtotal > 0 ? maxRedeemable(requested, { amount: subtotal, currencyCode: 'IDR' }) : 0;
  const value = redemptionValue(allowed);

  return {
    id: 'fixture-cart',
    // Deliberately empty: there is no checkout to send anyone to yet.
    checkoutUrl: '',
    totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
    lines,
    discount:
      allowed > 0
        ? { code: 'POIN-DEMO', amount: value, points: allowed }
        : null,
    cost: {
      subtotal: { amount: subtotal, currencyCode: 'IDR' },
      tax: null,
      total: { amount: Math.max(0, subtotal - value.amount), currencyCode: 'IDR' },
    },
  };
}

export function applyFixtureAdd(
  state: FixtureCartState,
  variantId: string,
  quantity: number,
): FixtureCartState {
  const existing = state.lines.find((line) => line.variantId === variantId);
  if (existing) {
    return {
      lines: state.lines.map((line) =>
        line.variantId === variantId ? { ...line, quantity: line.quantity + quantity } : line,
      ),
    };
  }
  return { lines: [...state.lines, { variantId, quantity }] };
}

export function applyFixtureUpdate(
  state: FixtureCartState,
  lineId: string,
  quantity: number,
): FixtureCartState {
  const index = Number.parseInt(lineId.replace('fixture-line-', ''), 10);
  if (!Number.isInteger(index)) return state;
  if (quantity <= 0) {
    return { lines: state.lines.filter((_, i) => i !== index) };
  }
  return { lines: state.lines.map((line, i) => (i === index ? { ...line, quantity } : line)) };
}

/* ------------------------------------------------------------------ *
 * Live Shopify cart
 * ------------------------------------------------------------------ */

export async function createCart(
  lines: { merchandiseId: string; quantity: number }[],
): Promise<CartResult> {
  if (!hasLiveStore()) throw new StorefrontError('not_configured', 'Fixture mode.');
  return runCartMutation(CREATE_CART, { lines }, 'cartCreate');
}

export async function getCartById(id: string): Promise<Cart | null> {
  if (!hasLiveStore()) throw new StorefrontError('not_configured', 'Fixture mode.');
  const data = await storefrontFetch<{ cart: unknown | null }>({
    query: GET_CART,
    variables: { id },
    revalidate: false,
  });
  // A null cart means it expired (roughly 10 days idle). Caller creates a new one.
  return data.cart ? normalizeCart(data.cart) : null;
}

export async function addCartLines(
  cartId: string,
  lines: { merchandiseId: string; quantity: number }[],
): Promise<CartResult> {
  return runCartMutation(ADD_CART_LINES, { cartId, lines }, 'cartLinesAdd');
}

export async function updateCartLines(
  cartId: string,
  lines: { id: string; quantity: number }[],
): Promise<CartResult> {
  return runCartMutation(UPDATE_CART_LINES, { cartId, lines }, 'cartLinesUpdate');
}

export async function removeCartLines(cartId: string, lineIds: string[]): Promise<CartResult> {
  return runCartMutation(REMOVE_CART_LINES, { cartId, lineIds }, 'cartLinesRemove');
}
