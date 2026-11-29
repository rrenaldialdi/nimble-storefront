import 'server-only';

import { hasAdminAccess, serverEnv } from '@/lib/env';
import { StorefrontError } from './types';

/**
 * Admin API transport.
 *
 * Separate from the Storefront client on purpose. This one carries a token
 * that can change the store — create discounts, edit products, read customers —
 * so the rules around it are stricter:
 *
 *   - It is never imported from anything a Client Component can reach.
 *   - It is never cached. A write that Next decided to replay from cache is a
 *     bug with a financial shape.
 *   - Its errors never carry the upstream body, which can echo the token's
 *     scopes and internal field names.
 *
 * Only the loyalty layer uses it, and only to mint one discount code.
 */

const REQUEST_TIMEOUT_MS = 10_000;

export async function adminFetch<TData>(options: {
  query: string;
  variables?: Record<string, unknown>;
}): Promise<TData> {
  if (!hasAdminAccess()) {
    throw new StorefrontError('not_configured', 'No Shopify Admin token configured.');
  }

  const env = serverEnv();
  const url = `https://${env.SHOPIFY_STORE_DOMAIN}/admin/api/${env.SHOPIFY_ADMIN_API_VERSION}/graphql.json`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': env.SHOPIFY_ADMIN_TOKEN as string,
    },
    body: JSON.stringify({ query: options.query, variables: options.variables ?? {} }),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new StorefrontError('network', `Admin API returned ${response.status}.`, response.status);
  }

  const body = (await response.json()) as {
    data?: TData;
    errors?: { message: string; extensions?: { code?: string } }[];
  };

  if (body.errors?.length) {
    console.error('[admin] GraphQL errors', {
      codes: body.errors.map((e) => e.extensions?.code ?? 'unknown'),
      count: body.errors.length,
    });
    throw new StorefrontError('graphql', 'The admin mutation was rejected.');
  }

  if (!body.data) {
    throw new StorefrontError('invalid_response', 'Admin API returned no data.');
  }

  return body.data;
}
