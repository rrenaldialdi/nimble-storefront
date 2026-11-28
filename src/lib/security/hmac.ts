import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Webhook signature verification.
 *
 * Two non-negotiables, both of which are routinely got wrong:
 *
 *  1. Compare with `timingSafeEqual`, never `===`. String comparison short-
 *     circuits on the first differing byte, which leaks the signature one byte
 *     at a time to anyone willing to measure.
 *  2. Hash the RAW request body. `await request.json()` then `JSON.stringify`
 *     reorders keys and changes whitespace, so the digest will never match.
 *     Read the body as text once, verify, then parse.
 */

export type SignatureEncoding = 'base64' | 'hex';

function safeCompare(a: Buffer, b: Buffer): boolean {
  // timingSafeEqual throws on length mismatch, which would itself be a leak.
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifyHmac(options: {
  rawBody: string;
  signature: string | null;
  secret: string;
  encoding?: SignatureEncoding;
  algorithm?: string;
}): boolean {
  const { rawBody, signature, secret, encoding = 'base64', algorithm = 'sha256' } = options;
  if (!signature) return false;

  const expected = createHmac(algorithm, secret).update(rawBody, 'utf8').digest();

  let received: Buffer;
  try {
    received = Buffer.from(signature, encoding);
  } catch {
    return false;
  }

  return safeCompare(expected, received);
}

/** Shopify signs webhooks with base64 SHA-256 in `X-Shopify-Hmac-Sha256`. */
export function verifyShopifyWebhook(rawBody: string, signature: string | null, secret: string) {
  return verifyHmac({ rawBody, signature, secret, encoding: 'base64' });
}

/**
 * Constant-time comparison for bearer-style shared secrets, e.g. the
 * revalidation token. Hashing first normalises length so the comparison does
 * not leak how long the real token is.
 */
export function verifySharedSecret(received: string | null, expected: string): boolean {
  if (!received) return false;
  const a = createHmac('sha256', 'compare').update(received).digest();
  const b = createHmac('sha256', 'compare').update(expected).digest();
  return safeCompare(a, b);
}
