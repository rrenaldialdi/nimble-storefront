import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

import { serverEnv } from '@/lib/env';
import { verifyShopifyWebhook } from '@/lib/security/hmac';
import { cacheTags } from '@/lib/shopify';

/**
 * Shopify webhook receiver.
 *
 * Purpose: keep cached pages honest. Desty pushes stock into Shopify, Shopify
 * fires `products/update`, and we drop exactly the affected cache tags. Without
 * this, a sold-out size stays buyable on the site for up to five minutes.
 *
 * This endpoint is public by necessity, so it defends itself:
 *   - rejects anything without a valid HMAC over the raw body
 *   - rejects topics it does not handle, rather than acting on them
 *   - always answers 2xx on success so Shopify does not retry-storm us
 */

export const runtime = 'nodejs'; // node:crypto, and the raw body must stay intact.
export const dynamic = 'force-dynamic';

const HANDLED_TOPICS = new Set([
  'products/create',
  'products/update',
  'products/delete',
  'collections/update',
  'inventory_levels/update',
]);

export async function POST(request: Request): Promise<NextResponse> {
  const env = serverEnv();

  if (!env.SHOPIFY_WEBHOOK_SECRET) {
    console.error('[webhook:shopify] SHOPIFY_WEBHOOK_SECRET is not configured.');
    return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  }

  // Raw text, read exactly once. Parsing before verifying would break the digest.
  const rawBody = await request.text();
  const signature = request.headers.get('x-shopify-hmac-sha256');

  if (!verifyShopifyWebhook(rawBody, signature, env.SHOPIFY_WEBHOOK_SECRET)) {
    // Deliberately vague: a precise reason tells an attacker what to fix.
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const topic = request.headers.get('x-shopify-topic') ?? '';
  const shopDomain = request.headers.get('x-shopify-shop-domain');

  // A valid signature from an unexpected shop means the secret is shared wrongly.
  if (env.SHOPIFY_STORE_DOMAIN && shopDomain && shopDomain !== env.SHOPIFY_STORE_DOMAIN) {
    console.error('[webhook:shopify] Signature valid but shop domain mismatched.', { topic });
    return NextResponse.json({ error: 'Unexpected shop' }, { status: 401 });
  }

  if (!HANDLED_TOPICS.has(topic)) {
    // 200, not 400: Shopify retries non-2xx, and an unhandled topic is not an error.
    return NextResponse.json({ ok: true, ignored: topic }, { status: 200 });
  }

  let payload: { handle?: string } = {};
  try {
    payload = JSON.parse(rawBody) as { handle?: string };
  } catch {
    return NextResponse.json({ error: 'Malformed payload' }, { status: 400 });
  }

  const revalidated: string[] = [];

  // Next 16 requires an explicit expiry profile. `{ expire: 0 }` means the next
  // request rebuilds — which is the point of a stock webhook.
  const IMMEDIATE = { expire: 0 } as const;
  const drop = (tag: string) => {
    revalidateTag(tag, IMMEDIATE);
    revalidated.push(tag);
  };

  if (topic.startsWith('products/') || topic.startsWith('inventory_levels/')) {
    drop(cacheTags.products);
    if (payload.handle) drop(cacheTags.product(payload.handle));
  }

  if (topic.startsWith('collections/')) {
    drop(cacheTags.collections);
    if (payload.handle) drop(cacheTags.collection(payload.handle));
  }

  console.info('[webhook:shopify] revalidated', { topic, tags: revalidated.length });
  return NextResponse.json({ ok: true, revalidated }, { status: 200 });
}

/** Explicitly refuse everything else rather than letting Next infer a 405. */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
