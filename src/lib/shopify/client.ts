import 'server-only';

import { hasLiveStore, serverEnv } from '@/lib/env';
import { StorefrontError } from './types';

/**
 * Shopify Storefront API transport.
 *
 * Responsibilities, and nothing else: build the request, enforce a timeout,
 * retry the retryable, and turn every failure into a StorefrontError that
 * carries no upstream body. Shaping data is `normalize.ts`'s job.
 */

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 3;
const RETRY_BASE_DELAY_MS = 300;

export interface StorefrontRequest<TVariables> {
  query: string;
  variables?: TVariables;
  /** Cache tags for on-demand revalidation from the Shopify webhook. */
  tags?: string[];
  /** Seconds. Defaults to 1 hour; product pages override this. */
  revalidate?: number | false;
}

interface GraphQLResponse<TData> {
  data?: TData;
  errors?: { message: string; extensions?: { code?: string } }[];
}

function endpoint(): string {
  const env = serverEnv();
  if (!env.SHOPIFY_STORE_DOMAIN) {
    throw new StorefrontError('not_configured', 'SHOPIFY_STORE_DOMAIN is not set.');
  }
  return `https://${env.SHOPIFY_STORE_DOMAIN}/api/${env.SHOPIFY_API_VERSION}/graphql.json`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Retry on transport failures and Shopify's throttles, never on a 4xx we caused. */
function isRetryable(status: number): boolean {
  return status === 429 || status === 408 || status >= 500;
}

export async function storefrontFetch<TData, TVariables = Record<string, unknown>>(
  request: StorefrontRequest<TVariables>,
): Promise<TData> {
  if (!hasLiveStore()) {
    throw new StorefrontError(
      'not_configured',
      'No Shopify store configured. The app is running on fixtures.',
    );
  }

  const env = serverEnv();
  const url = endpoint();
  let lastError: StorefrontError | undefined;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Public, read-only scope. Still never logged and never echoed.
          'X-Shopify-Storefront-Access-Token': env.SHOPIFY_STOREFRONT_TOKEN as string,
        },
        body: JSON.stringify({
          query: request.query,
          variables: request.variables ?? {},
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: {
          revalidate: request.revalidate ?? 3600,
          tags: request.tags ?? [],
        },
      });

      if (!response.ok) {
        const retryable = isRetryable(response.status);
        lastError = new StorefrontError(
          response.status === 429 ? 'rate_limited' : 'network',
          `Storefront API returned ${response.status}.`,
          response.status,
        );
        if (retryable && attempt < MAX_ATTEMPTS) {
          await sleep(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1));
          continue;
        }
        throw lastError;
      }

      const body = (await response.json()) as GraphQLResponse<TData>;

      if (body.errors?.length) {
        // Shopify's messages can name internal fields. Log server-side, return a generic error.
        console.error('[storefront] GraphQL errors', {
          codes: body.errors.map((e) => e.extensions?.code ?? 'unknown'),
          count: body.errors.length,
        });
        throw new StorefrontError('graphql', 'The storefront query was rejected.');
      }

      if (!body.data) {
        throw new StorefrontError('invalid_response', 'Storefront API returned no data.');
      }

      return body.data;
    } catch (error) {
      if (error instanceof StorefrontError) {
        if (error.code === 'graphql' || error.code === 'invalid_response') throw error;
        lastError = error;
      } else if (error instanceof DOMException && error.name === 'TimeoutError') {
        lastError = new StorefrontError('network', 'Storefront API request timed out.');
      } else {
        lastError = new StorefrontError('network', 'Storefront API request failed.');
      }

      if (attempt === MAX_ATTEMPTS) break;
      await sleep(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1));
    }
  }

  throw lastError ?? new StorefrontError('network', 'Storefront API request failed.');
}

/** Cache tag helpers. The webhook route revalidates by these exact strings. */
export const cacheTags = {
  products: 'products',
  product: (handle: string) => `product:${handle}`,
  collections: 'collections',
  collection: (handle: string) => `collection:${handle}`,
} as const;
