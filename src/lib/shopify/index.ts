import 'server-only';

import { hasLiveStore } from '@/lib/env';
import { cacheTags, storefrontFetch } from './client';
import {
  fixtureCollections,
  fixtureProductSummaries,
  findFixtureCollection,
  findFixtureProduct,
} from './fixtures';
import { normalizeCollection, normalizeProduct, normalizeProductSummary } from './normalize';
import {
  GET_COLLECTION_WITH_PRODUCTS,
  GET_PRODUCT_BY_HANDLE,
  LIST_COLLECTIONS,
  LIST_PRODUCTS,
  LIST_PRODUCT_HANDLES,
} from './queries';
import type { Collection, Page, Product, ProductSummary } from './types';

/**
 * The storefront's public data API.
 *
 * Every function here answers the same way whether a Shopify store is
 * configured or not. That is the whole point: the site is buildable,
 * reviewable and demoable today, and connecting the real store is an env-var
 * change rather than a refactor.
 *
 * Nothing above this layer imports from `./client`, `./queries` or `./fixtures`.
 */

export type { Cart, Collection, Product, ProductSummary, ProductVariant } from './types';
export { StorefrontError } from './types';

const PRODUCT_REVALIDATE_SECONDS = 300; // 5 min — stock moves when Desty syncs.
const CONTENT_REVALIDATE_SECONDS = 3600;

export async function getProduct(handle: string): Promise<Product | null> {
  if (!hasLiveStore()) return findFixtureProduct(handle);

  const data = await storefrontFetch<{ product: unknown | null }>({
    query: GET_PRODUCT_BY_HANDLE,
    variables: { handle },
    tags: [cacheTags.products, cacheTags.product(handle)],
    revalidate: PRODUCT_REVALIDATE_SECONDS,
  });

  return data.product ? normalizeProduct(data.product) : null;
}

export interface ListProductsOptions {
  first?: number;
  after?: string | null;
  /** Shopify search syntax, e.g. `tag:'cat:shorts'`. */
  query?: string;
  sortKey?: 'BEST_SELLING' | 'CREATED_AT' | 'PRICE' | 'TITLE' | 'RELEVANCE';
}

export async function listProducts(
  options: ListProductsOptions = {},
): Promise<Page<ProductSummary>> {
  const first = Math.min(options.first ?? 24, 100);

  if (!hasLiveStore()) {
    return {
      items: fixtureProductSummaries.slice(0, first),
      pageInfo: { hasNextPage: false, endCursor: null },
    };
  }

  const data = await storefrontFetch<{
    products: { nodes: unknown[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };
  }>({
    query: LIST_PRODUCTS,
    variables: {
      first,
      after: options.after ?? null,
      query: options.query ?? null,
      sortKey: options.sortKey ?? 'BEST_SELLING',
    },
    tags: [cacheTags.products],
    revalidate: PRODUCT_REVALIDATE_SECONDS,
  });

  return {
    items: data.products.nodes.map(normalizeProductSummary),
    pageInfo: data.products.pageInfo,
  };
}

export async function getCollection(
  handle: string,
  options: { first?: number; after?: string | null } = {},
): Promise<{ collection: Collection; products: Page<ProductSummary> } | null> {
  const first = Math.min(options.first ?? 24, 100);

  if (!hasLiveStore()) {
    const collection = findFixtureCollection(handle);
    if (!collection) return null;
    return {
      collection,
      products: {
        items: fixtureProductSummaries.slice(0, first),
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    };
  }

  const data = await storefrontFetch<{
    collection: {
      products: {
        nodes: unknown[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    } | null;
  }>({
    query: GET_COLLECTION_WITH_PRODUCTS,
    variables: { handle, first, after: options.after ?? null },
    tags: [cacheTags.collections, cacheTags.collection(handle)],
    revalidate: PRODUCT_REVALIDATE_SECONDS,
  });

  if (!data.collection) return null;

  return {
    collection: normalizeCollection(data.collection),
    products: {
      items: data.collection.products.nodes.map(normalizeProductSummary),
      pageInfo: data.collection.products.pageInfo,
    },
  };
}

export async function listCollections(first = 50): Promise<Collection[]> {
  if (!hasLiveStore()) return fixtureCollections;

  const data = await storefrontFetch<{ collections: { nodes: unknown[] } }>({
    query: LIST_COLLECTIONS,
    variables: { first: Math.min(first, 100) },
    tags: [cacheTags.collections],
    revalidate: CONTENT_REVALIDATE_SECONDS,
  });

  return data.collections.nodes.map(normalizeCollection);
}

/**
 * Every product handle, paginated through to the end. Used by
 * `generateStaticParams` and the sitemap, so it must not silently truncate.
 */
export async function listAllProductHandles(): Promise<{ handle: string; updatedAt: string }[]> {
  if (!hasLiveStore()) {
    return fixtureProductSummaries.map((p) => ({
      handle: p.handle,
      updatedAt: '2026-11-01T00:00:00.000Z',
    }));
  }

  const handles: { handle: string; updatedAt: string }[] = [];
  let after: string | null = null;
  // Hard ceiling so a pagination bug upstream cannot spin forever during a build.
  for (let page = 0; page < 50; page += 1) {
    const data: {
      products: {
        nodes: { handle: string; updatedAt: string }[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    } = await storefrontFetch({
      query: LIST_PRODUCT_HANDLES,
      variables: { first: 250, after },
      tags: [cacheTags.products],
      revalidate: CONTENT_REVALIDATE_SECONDS,
    });

    handles.push(...data.products.nodes);
    if (!data.products.pageInfo.hasNextPage) break;
    after = data.products.pageInfo.endCursor;
  }

  return handles;
}

export { cacheTags };
