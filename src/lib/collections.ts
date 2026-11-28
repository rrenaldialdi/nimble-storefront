import type { Product, ProductSummary } from '@/lib/shopify/types';
import { CATEGORIES, type CategorySlug, type Gender } from '@/lib/taxonomy';

/**
 * Shop collections.
 *
 * NIMBLE asked for seven ways into the catalogue: men, women and unisex each
 * split into top and bottom, plus accessories, new collection, back in stock
 * and sale.
 *
 * Those are not seven of the same thing, and treating them as one list is how
 * a storefront ends up with stale merchandising. Three kinds live here:
 *
 *   - **Structural** (men/women/unisex x top/bottom, accessories). Read from
 *     facets the merchandiser already maintains. Nothing extra to keep up.
 *   - **Computed** (new, sale). Derived every request from data the store
 *     already has — a publish date and a compare-at price. These can never go
 *     stale because nobody maintains them.
 *   - **Flagged** (back in stock). Cannot be computed: "came back" is a fact
 *     about history, not about the product as it is now. It needs either a tag
 *     someone sets at restock or a stored inventory history. The tag is what
 *     this supports today; see docs/CLIENT-BRIEF.md.
 */

/** Where a garment sits on the body. Accessories are neither. */
export const GROUPS = ['top', 'bottom', 'accessories'] as const;
export type Group = (typeof GROUPS)[number];

/**
 * Category to group. Exhaustive over `CATEGORIES` by construction: the
 * `satisfies` below fails the build if a category is added without deciding
 * which group it belongs to, rather than letting it quietly vanish from
 * every menu.
 */
export const CATEGORY_GROUP = {
  shorts: 'bottom',
  tights: 'bottom',
  singlet: 'top',
  tee: 'top',
  'long-sleeve': 'top',
  jacket: 'top',
  socks: 'accessories',
  cap: 'accessories',
  accessories: 'accessories',
} as const satisfies Record<CategorySlug, Group>;

export function groupOf(category: string | null): Group | null {
  // `ProductAttributes.category` is a plain string: it comes from a tag a
  // merchandiser typed, so an unknown value is expected rather than exceptional
  // and belongs in no group instead of throwing.
  if (!category || !(category in CATEGORY_GROUP)) return null;
  return CATEGORY_GROUP[category as CategorySlug];
}

/** Categories in a group, in the order they are listed in the taxonomy. */
export function categoriesInGroup(group: Group): CategorySlug[] {
  return (Object.keys(CATEGORIES) as CategorySlug[]).filter((c) => CATEGORY_GROUP[c] === group);
}

// --- computed collections --------------------------------------------------

/** A garment counts as new for this long after the store publishes it. */
export const NEW_FOR_DAYS = 45;

/**
 * Published recently.
 *
 * Deliberately a date rather than a `new` tag. A tag has to be removed by hand,
 * and the tag nobody removed is why "New In" on most storefronts is a year old.
 */
export function isNew(product: { publishedAt?: string | null }, now = new Date()): boolean {
  if (!product.publishedAt) return false;
  const published = Date.parse(product.publishedAt);
  if (Number.isNaN(published)) return false;
  const age = now.getTime() - published;
  return age >= 0 && age <= NEW_FOR_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Discounted.
 *
 * Read from the price itself, never from a `sale` tag: the price is what the
 * customer is charged, so deriving the badge from it means the badge and the
 * checkout can never disagree.
 */
export function isOnSale(product: {
  priceRange: { min: { amount: number } };
  compareAtPrice?: { amount: number } | null;
}): boolean {
  const compareAt = product.compareAtPrice?.amount ?? 0;
  return compareAt > product.priceRange.min.amount;
}

/** The tag a merchandiser sets at restock. Namespaced like every other facet. */
export const BACK_IN_STOCK_TAG = 'flag:back-in-stock';

/**
 * Flagged as restocked, and actually buyable.
 *
 * The availability check is not redundant: the tag outlives the restock it
 * described, and a "back in stock" row that cannot be added to a cart is worse
 * than no row at all.
 */
export function isBackInStock(product: {
  tags?: readonly string[];
  availableForSale: boolean;
}): boolean {
  return product.availableForSale && (product.tags ?? []).includes(BACK_IN_STOCK_TAG);
}

// --- filtering -------------------------------------------------------------

export interface CollectionFilter {
  gender?: Gender | null;
  group?: Group | null;
  category?: CategorySlug | null;
}

/**
 * Applies a structural filter.
 *
 * Unisex is a value a garment carries, not a bucket that holds everything, so
 * `gender: 'mens'` returns menswear only. Whether the men's menu should also
 * show unisex stock is a merchandising decision, and it belongs to whoever
 * builds the menu — not buried in here where nobody would find it.
 */
export function matchesFilter(
  product: Pick<ProductSummary, 'attributes'>,
  filter: CollectionFilter,
): boolean {
  const { category, gender } = product.attributes;

  if (filter.gender && gender !== filter.gender) return false;
  if (filter.category && category !== filter.category) return false;
  if (filter.group && groupOf(category) !== filter.group) return false;
  return true;
}

/** Product summaries carry no publish date or tags, so those collections take full products. */
export type Restockable = Pick<Product, 'tags' | 'availableForSale'>;
