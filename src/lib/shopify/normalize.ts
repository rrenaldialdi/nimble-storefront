import { parseMoney } from '@/lib/money';
import { compareSizes, deriveAttributes } from '@/lib/taxonomy';
import type {
  Cart,
  CartDiscount,
  CartLine,
  Collection,
  Image,
  Product,
  ProductSummary,
  ProductVariant,
  SizeChart,
} from './types';

/**
 * The boundary between Shopify's shapes and ours.
 *
 * Everything here is defensive: Shopify fields are nullable far more often than
 * the schema suggests once a merchandiser is mid-edit, and a storefront that
 * throws on a missing alt text is a storefront that 500s during a photoshoot.
 * Missing data degrades; it does not crash.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = any;
/* eslint-enable @typescript-eslint/no-explicit-any */

function normalizeImage(raw: Raw, fallbackAlt: string): Image | null {
  if (!raw?.url) return null;
  return {
    url: raw.url,
    // Empty alt text on a product photo is an accessibility failure, so the
    // product title stands in rather than shipping alt="".
    altText: raw.altText?.trim() || fallbackAlt,
    width: Number(raw.width) || 1200,
    height: Number(raw.height) || 1500,
  };
}

function normalizeImages(nodes: Raw[], fallbackAlt: string): Image[] {
  if (!Array.isArray(nodes)) return [];
  return nodes
    .map((node) => normalizeImage(node, fallbackAlt))
    .filter((image): image is Image => image !== null);
}

function normalizeVariant(raw: Raw, productTitle: string): ProductVariant {
  return {
    id: String(raw.id),
    sku: raw.sku ?? '',
    title: raw.title ?? '',
    availableForSale: Boolean(raw.availableForSale),
    quantityAvailable: typeof raw.quantityAvailable === 'number' ? raw.quantityAvailable : null,
    price: parseMoney(raw.price?.amount ?? '0', raw.price?.currencyCode ?? 'IDR'),
    compareAtPrice: raw.compareAtPrice
      ? parseMoney(raw.compareAtPrice.amount, raw.compareAtPrice.currencyCode)
      : null,
    selectedOptions: Array.isArray(raw.selectedOptions)
      ? raw.selectedOptions.map((o: Raw) => ({ name: o.name, value: o.value }))
      : [],
    image: normalizeImage(raw.image, productTitle),
  };
}

/**
 * Metafields arrive as an array that is positionally aligned with the
 * identifiers we asked for, with `null` in the slots that are unset. Indexing
 * it by position is a trap; it is keyed here instead.
 */
function metafieldMap(nodes: Raw): Map<string, string> {
  const map = new Map<string, string>();
  if (!Array.isArray(nodes)) return map;
  for (const node of nodes) {
    if (node?.key && typeof node.value === 'string') map.set(node.key, node.value);
  }
  return map;
}

/**
 * Parses the size chart metafield. Shopify stores JSON metafields as a string,
 * and a merchandiser editing one by hand WILL eventually save something
 * malformed, so a bad chart degrades to no chart rather than a 500.
 */
function parseSizeChart(value: string | undefined): SizeChart | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Raw;
    if (!Array.isArray(parsed?.rows) || !Array.isArray(parsed?.columns)) return null;
    const rows = parsed.rows
      .filter((row: Raw) => typeof row?.size === 'string' && row.measurements)
      .map((row: Raw) => ({ size: row.size, measurements: row.measurements }));
    if (rows.length === 0) return null;
    return {
      columns: parsed.columns.filter((c: unknown) => typeof c === 'string'),
      unit: 'cm',
      rows,
      tolerance: typeof parsed.tolerance === 'string' ? parsed.tolerance : null,
    };
  } catch {
    console.error('[normalize] size_chart metafield was not valid JSON');
    return null;
  }
}

function parseCare(value: string | undefined): string[] {
  if (!value) return [];
  // Shopify list metafields serialise as a JSON array; a plain text one is newline separated.
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    /* falls through to newline handling */
  }
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function normalizeProduct(raw: Raw): Product {
  const title = raw.title ?? 'Untitled';
  const variantNodes: Raw[] = raw.variants?.nodes ?? [];
  const variants = variantNodes.map((v) => normalizeVariant(v, title));
  const tags: string[] = Array.isArray(raw.tags) ? raw.tags : [];

  const options = (raw.options ?? []).map((option: Raw) => {
    // Shopify returns option values as `{ name }` objects under optionValues.
    const values: string[] = Array.isArray(option.values)
      ? option.values.map((v: Raw) => (typeof v === 'string' ? v : v?.name)).filter(Boolean)
      : [];
    const isSize = /size|ukuran/i.test(option.name ?? '');
    return {
      id: String(option.id),
      name: option.name ?? '',
      values: isSize ? [...values].sort(compareSizes) : values,
    };
  });

  const currency = raw.priceRange?.minVariantPrice?.currencyCode ?? 'IDR';
  const metafields = metafieldMap(raw.metafields);

  return {
    id: String(raw.id),
    handle: raw.handle,
    title,
    description: raw.description ?? '',
    descriptionHtml: raw.descriptionHtml ?? '',
    availableForSale: Boolean(raw.availableForSale),
    featuredImage: normalizeImage(raw.featuredImage, title),
    // Shopify only ever serves photographs. The render case exists for the
    // fixture catalogue; see lib/shopify/fixtures.ts.
    imagery: 'photograph',
    images: normalizeImages(raw.images?.nodes ?? [], title),
    options,
    variants,
    priceRange: {
      min: parseMoney(raw.priceRange?.minVariantPrice?.amount ?? '0', currency),
      max: parseMoney(raw.priceRange?.maxVariantPrice?.amount ?? '0', currency),
    },
    tags,
    productType: raw.productType ?? '',
    attributes: deriveAttributes({
      tags,
      productType: raw.productType,
      skus: variants.map((v) => v.sku).filter(Boolean),
    }),
    fabric: metafields.get('fabric') ?? null,
    composition: metafields.get('composition') ?? null,
    care: parseCare(metafields.get('care')),
    sizeChart: parseSizeChart(metafields.get('size_chart')),
    updatedAt: raw.updatedAt ?? new Date(0).toISOString(),
    seo: {
      title: raw.seo?.title?.trim() || title,
      description: raw.seo?.description?.trim() || (raw.description ?? '').slice(0, 155),
    },
  };
}

export function normalizeProductSummary(raw: Raw): ProductSummary {
  const title = raw.title ?? 'Untitled';
  const tags: string[] = Array.isArray(raw.tags) ? raw.tags : [];
  const skus: string[] = (raw.variants?.nodes ?? [])
    .map((v: Raw) => v?.sku)
    .filter((sku: unknown): sku is string => typeof sku === 'string' && sku.length > 0);
  const currency = raw.priceRange?.minVariantPrice?.currencyCode ?? 'IDR';

  // Summaries deliberately carry no metafields: fabric, care and the size chart
  // are detail-page concerns, and a grid of 40 products should not pay for them.
  //
  // They DO carry the publish date, the compare-at price and the tags, because
  // the New, Sale and Back in Stock collections are decided from those and a
  // second round trip per card to find out would be absurd.
  const compareAtRaw = raw.compareAtPriceRange?.minVariantPrice?.amount;
  const compareAt = compareAtRaw ? parseMoney(compareAtRaw, currency) : null;
  const min = parseMoney(raw.priceRange?.minVariantPrice?.amount ?? '0', currency);

  return {
    id: String(raw.id),
    handle: raw.handle,
    title,
    featuredImage: normalizeImage(raw.featuredImage, title),
    imagery: 'photograph',
    priceRange: {
      min,
      max: parseMoney(raw.priceRange?.maxVariantPrice?.amount ?? '0', currency),
    },
    // Shopify returns a compare-at equal to the price on undiscounted products
    // rather than null, so it is normalised away here. Left in, every product
    // would read as on sale at 0% off.
    compareAtPrice: compareAt && compareAt.amount > min.amount ? compareAt : null,
    availableForSale: Boolean(raw.availableForSale),
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : null,
    tags,
    attributes: deriveAttributes({ tags, productType: raw.productType, skus }),
  };
}

export function normalizeCollection(raw: Raw): Collection {
  const title = raw.title ?? 'Untitled';
  return {
    id: String(raw.id),
    handle: raw.handle,
    title,
    description: raw.description ?? '',
    image: normalizeImage(raw.image, title),
    seo: {
      title: raw.seo?.title?.trim() || title,
      description: raw.seo?.description?.trim() || (raw.description ?? '').slice(0, 155),
    },
  };
}

function normalizeCartLine(raw: Raw): CartLine | null {
  const merchandise = raw?.merchandise;
  if (!merchandise?.id) return null;
  const productTitle = merchandise.product?.title ?? '';
  const currency = raw.cost?.totalAmount?.currencyCode ?? 'IDR';

  return {
    id: String(raw.id),
    quantity: Number(raw.quantity) || 0,
    merchandise: {
      id: String(merchandise.id),
      title: merchandise.title ?? '',
      sku: merchandise.sku ?? '',
      image: normalizeImage(merchandise.image, productTitle),
      selectedOptions: Array.isArray(merchandise.selectedOptions)
        ? merchandise.selectedOptions.map((o: Raw) => ({ name: o.name, value: o.value }))
        : [],
      product: {
        handle: merchandise.product?.handle ?? '',
        title: productTitle,
      },
    },
    cost: {
      total: parseMoney(raw.cost?.totalAmount?.amount ?? '0', currency),
      amountPerQuantity: parseMoney(raw.cost?.amountPerQuantity?.amount ?? '0', currency),
    },
  };
}

/**
 * The cart's discount, if any.
 *
 * Shopify keeps the code and the money it saved in two unrelated places, and
 * a code the customer typed that does not apply still comes back in
 * `discountCodes` with `applicable: false`. Only an applicable code with a
 * non-zero allocation is a discount; anything else is a string the customer
 * typed, and showing it as money off is a promise the checkout will break.
 */
function normalizeCartDiscount(raw: Raw, currency: string): CartDiscount | null {
  const codes: Raw[] = Array.isArray(raw.discountCodes) ? raw.discountCodes : [];
  const applied = codes.find((entry: Raw) => entry?.applicable && entry?.code);
  if (!applied) return null;

  const allocations: Raw[] = Array.isArray(raw.discountAllocations)
    ? raw.discountAllocations
    : [];
  const amount = allocations.reduce((sum: number, allocation: Raw) => {
    const value = Number.parseFloat(allocation?.discountedAmount?.amount ?? '0');
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);

  if (amount <= 0) return null;

  return {
    code: String(applied.code),
    amount: { amount: Math.round(amount), currencyCode: currency },
    // Shopify has no idea a code came from points. The loyalty layer reads
    // that back from its own record; see lib/loyalty/actions.ts.
    points: null,
  };
}

export function normalizeCart(raw: Raw): Cart {
  const currency = raw.cost?.totalAmount?.currencyCode ?? 'IDR';
  const lines = (raw.lines?.nodes ?? [])
    .map(normalizeCartLine)
    .filter((line: CartLine | null): line is CartLine => line !== null);

  return {
    id: String(raw.id),
    checkoutUrl: raw.checkoutUrl,
    totalQuantity: Number(raw.totalQuantity) || 0,
    lines,
    discount: normalizeCartDiscount(raw, currency),
    cost: {
      subtotal: parseMoney(raw.cost?.subtotalAmount?.amount ?? '0', currency),
      tax: raw.cost?.totalTaxAmount
        ? parseMoney(raw.cost.totalTaxAmount.amount, raw.cost.totalTaxAmount.currencyCode)
        : null,
      total: parseMoney(raw.cost?.totalAmount?.amount ?? '0', currency),
    },
  };
}
