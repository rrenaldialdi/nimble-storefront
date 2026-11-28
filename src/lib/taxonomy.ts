import type { ProductAttributes } from '@/lib/shopify/types';

/**
 * Product taxonomy.
 *
 * The governing constraint: Desty is the stock master and syncs to Shopify by
 * SKU. Anything Desty can overwrite is unsafe to derive meaning from — product
 * titles get rewritten for marketplace SEO, descriptions get localised, and
 * collections do not exist on Shopee or Tokopedia at all.
 *
 * So facets are read from two places Desty does not touch:
 *   1. Namespaced tags  (`cat:shorts`, `inseam:3`)
 *   2. The SKU itself   (`NMB-SHT-AGL3-BLK-M`)
 *
 * Tags win when present; the SKU is the fallback. Both are checked, and a
 * disagreement is surfaced by `auditProduct` rather than silently resolved.
 *
 * Full rationale and the authoring rules live in docs/TAXONOMY.md.
 */

export const TAG_NAMESPACE_SEPARATOR = ':';

/** Facet namespaces the storefront understands. Unknown namespaces are ignored, not errors. */
export const FACET_NAMESPACES = ['cat', 'gender', 'inseam', 'use', 'color', 'series'] as const;

export type FacetNamespace = (typeof FACET_NAMESPACES)[number];

/**
 * Canonical categories. The value is the URL segment, so renaming one is a
 * redirect, not a silent 404 — see `CATEGORY_ALIASES`.
 */
export const CATEGORIES = {
  shorts: { label: 'Shorts', labelId: 'Celana Pendek' },
  tights: { label: 'Tights', labelId: 'Celana Panjang' },
  singlet: { label: 'Singlets', labelId: 'Singlet' },
  tee: { label: 'Tees', labelId: 'Kaos' },
  'long-sleeve': { label: 'Long Sleeve', labelId: 'Lengan Panjang' },
  jacket: { label: 'Jackets', labelId: 'Jaket' },
  socks: { label: 'Socks', labelId: 'Kaos Kaki' },
  cap: { label: 'Caps', labelId: 'Topi' },
  accessories: { label: 'Accessories', labelId: 'Aksesoris' },
} as const satisfies Record<string, { label: string; labelId: string }>;

export type CategorySlug = keyof typeof CATEGORIES;

/** Old slug -> current slug. Drives permanent redirects so links never rot. */
export const CATEGORY_ALIASES: Record<string, CategorySlug> = {
  'celana-pendek': 'shorts',
  'race-shorts': 'shorts',
  't-shirt': 'tee',
};

/** Three-letter SKU segment -> category. Keep in sync with the SKU spec. */
export const SKU_CATEGORY_CODES: Record<string, CategorySlug> = {
  SHT: 'shorts',
  TGT: 'tights',
  SGL: 'singlet',
  TEE: 'tee',
  LSV: 'long-sleeve',
  JKT: 'jacket',
  SCK: 'socks',
  CAP: 'cap',
  ACC: 'accessories',
};

export const GENDERS = ['unisex', 'mens', 'womens'] as const;
export type Gender = (typeof GENDERS)[number];

export const USES = ['race', 'training', 'recovery'] as const;
export type Use = (typeof USES)[number];

/**
 * Size order for display. Apparel sizes must never sort alphabetically —
 * 'L, M, S, XL' is the classic bug. Unknown sizes sort last, in input order.
 */
export const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const;

export function compareSizes(a: string, b: string): number {
  const ia = SIZE_ORDER.indexOf(a.toUpperCase() as (typeof SIZE_ORDER)[number]);
  const ib = SIZE_ORDER.indexOf(b.toUpperCase() as (typeof SIZE_ORDER)[number]);
  if (ia === -1 && ib === -1) return 0;
  if (ia === -1) return 1;
  if (ib === -1) return -1;
  return ia - ib;
}

/** Parses `cat:shorts` into `['cat', 'shorts']`. Returns null for unnamespaced tags. */
export function parseTag(tag: string): [FacetNamespace, string] | null {
  const index = tag.indexOf(TAG_NAMESPACE_SEPARATOR);
  if (index <= 0) return null;
  const namespace = tag.slice(0, index).trim().toLowerCase();
  const value = tag
    .slice(index + 1)
    .trim()
    .toLowerCase();
  if (!value) return null;
  if (!(FACET_NAMESPACES as readonly string[]).includes(namespace)) return null;
  return [namespace as FacetNamespace, value];
}

export interface ParsedSku {
  brand: string;
  category: CategorySlug | null;
  /** Series plus optional inseam, e.g. 'AGL3' -> series 'agl', inseam 3. */
  series: string | null;
  inseamInches: number | null;
  colorCode: string | null;
  size: string | null;
}

const SKU_PATTERN = /^([A-Z]{3})-([A-Z]{3})-([A-Z]+)(\d+)?-([A-Z]{2,4})-([A-Z0-9]{1,4})$/;

/**
 * Parses the NIMBLE SKU convention: `NMB-SHT-AGL3-BLK-M`.
 * Returns null for anything that does not match, which is expected for legacy
 * SKUs carried over from the marketplaces.
 */
export function parseSku(sku: string): ParsedSku | null {
  const match = SKU_PATTERN.exec(sku.trim().toUpperCase());
  if (!match) return null;
  const [, brand, categoryCode, series, inseam, colorCode, size] = match;
  if (!brand || !categoryCode || !series || !colorCode || !size) return null;
  return {
    brand,
    category: SKU_CATEGORY_CODES[categoryCode] ?? null,
    series: series.toLowerCase(),
    inseamInches: inseam ? Number.parseInt(inseam, 10) : null,
    colorCode,
    size,
  };
}

/**
 * Derives facets for a product. Tags are authoritative; the SKU fills the gaps.
 * Never throws — an untagged product renders, it just does not filter.
 */
export function deriveAttributes(input: {
  tags: readonly string[];
  productType?: string;
  skus?: readonly string[];
}): ProductAttributes {
  const facets = new Map<FacetNamespace, string>();
  for (const tag of input.tags) {
    const parsed = parseTag(tag);
    if (parsed && !facets.has(parsed[0])) facets.set(parsed[0], parsed[1]);
  }

  const skuParse = input.skus?.map(parseSku).find((p): p is ParsedSku => p !== null) ?? null;

  const categoryTag = facets.get('cat');
  const category =
    (categoryTag && categoryTag in CATEGORIES ? (categoryTag as CategorySlug) : null) ??
    (categoryTag ? (CATEGORY_ALIASES[categoryTag] ?? null) : null) ??
    skuParse?.category ??
    null;

  const genderTag = facets.get('gender');
  const gender =
    genderTag && (GENDERS as readonly string[]).includes(genderTag) ? (genderTag as Gender) : null;

  const useTag = facets.get('use');
  const use = useTag && (USES as readonly string[]).includes(useTag) ? useTag : null;

  // Inseam comes from the tag ONLY.
  //
  // The SKU's trailing digit is not reliably an inseam: 'AGL2' is the Agile
  // 2-in-1 short, whose "2" is a construction, not inches. Falling back to the
  // SKU printed a 2" inseam on a product that has none. The SKU exists to match
  // Desty; tags exist to describe the garment. `auditProduct` flags a shorts or
  // tights product that is missing the tag.
  const inseamTag = facets.get('inseam');
  const inseamFromTag = inseamTag ? Number.parseInt(inseamTag, 10) : Number.NaN;
  const inseamInches = Number.isFinite(inseamFromTag) ? inseamFromTag : null;

  return {
    category,
    gender,
    inseamInches,
    use,
    colorFamily: facets.get('color') ?? null,
    series: facets.get('series') ?? skuParse?.series ?? null,
  };
}

export interface TaxonomyFinding {
  level: 'error' | 'warning';
  code: string;
  message: string;
}

/**
 * Checks one product's taxonomy health. Run this in CI against the live store
 * so a merchandiser's typo fails a build instead of quietly emptying a filter.
 */
export function auditProduct(input: {
  handle: string;
  tags: readonly string[];
  skus: readonly string[];
}): TaxonomyFinding[] {
  const findings: TaxonomyFinding[] = [];
  const attributes = deriveAttributes(input);

  if (!attributes.category) {
    findings.push({
      level: 'error',
      code: 'missing_category',
      message: `${input.handle} has no cat: tag and no parseable SKU category.`,
    });
  }

  if (!attributes.gender) {
    findings.push({
      level: 'warning',
      code: 'missing_gender',
      message: `${input.handle} has no gender: tag, so it is absent from gender filters.`,
    });
  }

  // Runners shop shorts and tights by inseam. A product in those categories
  // without the tag is invisible to the filter customers reach for first.
  if (
    (attributes.category === 'shorts' || attributes.category === 'tights') &&
    attributes.inseamInches === null
  ) {
    findings.push({
      level: 'warning',
      code: 'missing_inseam',
      message: `${input.handle} is a ${attributes.category} with no inseam: tag.`,
    });
  }

  const unparseable = input.skus.filter((sku) => parseSku(sku) === null);
  if (unparseable.length > 0) {
    findings.push({
      level: 'warning',
      code: 'legacy_sku',
      message: `${input.handle} has SKUs outside the NIMBLE convention: ${unparseable.join(', ')}. Desty matches on SKU, so these will not sync.`,
    });
  }

  // A tag that disagrees with the SKU means two sources of truth. Say so.
  const skuCategory = input.skus.map(parseSku).find((p) => p?.category)?.category;
  const tagCategory = input.tags.map(parseTag).find((p) => p?.[0] === 'cat')?.[1];
  if (skuCategory && tagCategory && skuCategory !== tagCategory) {
    findings.push({
      level: 'error',
      code: 'category_conflict',
      message: `${input.handle}: tag says '${tagCategory}', SKU says '${skuCategory}'.`,
    });
  }

  return findings;
}

export function categoryLabel(slug: CategorySlug, locale: 'en' | 'id' = 'en'): string {
  return locale === 'id' ? CATEGORIES[slug].labelId : CATEGORIES[slug].label;
}

export function resolveCategorySlug(input: string): CategorySlug | null {
  const normalised = input.trim().toLowerCase();
  if (normalised in CATEGORIES) return normalised as CategorySlug;
  return CATEGORY_ALIASES[normalised] ?? null;
}
