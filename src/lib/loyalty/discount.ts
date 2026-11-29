import 'server-only';

import { randomBytes } from 'node:crypto';

import { adminFetch } from '@/lib/shopify/admin';
import type { Money } from '@/lib/shopify/types';

/**
 * Turning points into something Shopify understands.
 *
 * Shopify has no concept of points, so a redemption becomes a discount code
 * that this app mints on the spot. Four properties make that code safe to hand
 * out, and all four matter:
 *
 *   1. It is bound to one customer. A code that leaks is useless to anyone
 *      else, which is what stops a redemption ending up on a coupon site.
 *   2. It can be used once.
 *   3. It expires in two hours. An abandoned cart must not leave a live code
 *      behind that the customer's points have already been debited for.
 *   4. It combines with nothing. Points on top of a sale price is a decision
 *      for the client to make deliberately, not one to inherit from a default.
 *
 * Note the order of operations this implies: the code is created BEFORE the
 * order exists, so the points are committed at redemption, not at checkout. If
 * the customer abandons the cart, the code expires but the debit stands until
 * something reverses it. That reversal is the job of the points store this app
 * does not yet have — see docs/LOYALTY.md.
 */

const CODE_TTL_MS = 2 * 60 * 60 * 1000;

const CREATE_CODE = /* GraphQL */ `
  mutation CreatePointsDiscount($input: DiscountCodeBasicInput!) {
    discountCodeBasicCreate(basicCodeDiscount: $input) {
      codeDiscountNode {
        id
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

/** Unambiguous alphabet: no O/0, no I/1, so a code read aloud still works. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function code(): string {
  const bytes = randomBytes(8);
  let out = '';
  for (const byte of bytes) out += ALPHABET[byte % ALPHABET.length];
  return `POIN-${out}`;
}

export interface MintedCode {
  code: string;
  amount: Money;
  points: number;
}

export async function mintPointsDiscount(options: {
  customerId: string;
  points: number;
  amount: Money;
}): Promise<MintedCode> {
  const value = code();
  const now = new Date();

  const data = await adminFetch<{
    discountCodeBasicCreate: {
      codeDiscountNode: { id: string } | null;
      userErrors: { field: string[] | null; message: string; code: string | null }[];
    };
  }>({
    query: CREATE_CODE,
    variables: {
      input: {
        title: `${options.points} poin — ${options.customerId}`,
        code: value,
        startsAt: now.toISOString(),
        endsAt: new Date(now.getTime() + CODE_TTL_MS).toISOString(),
        customerSelection: { customers: { add: [options.customerId] } },
        customerGets: {
          value: {
            discountAmount: {
              amount: options.amount.amount,
              // The discount is spent on the first order that uses it, never
              // split across several.
              appliesOnEachItem: false,
            },
          },
          items: { all: true },
        },
        appliesOncePerCustomer: true,
        usageLimit: 1,
        combinesWith: {
          orderDiscounts: false,
          productDiscounts: false,
          shippingDiscounts: false,
        },
      },
    },
  });

  const payload = data.discountCodeBasicCreate;
  if (payload.userErrors.length > 0) {
    // These are business refusals at HTTP 200 — a duplicate code, a bad date,
    // a plan restriction. Logged with the code field, never the token.
    console.error('[loyalty] discount creation refused', {
      codes: payload.userErrors.map((e) => e.code ?? 'unknown'),
    });
    throw new Error('Shopify refused the points discount.');
  }

  return { code: value, amount: options.amount, points: options.points };
}
