import { parseMoney } from '@/lib/money';
import { compareSizes, deriveAttributes } from '@/lib/taxonomy';
import type {
  Cart,
  CartLine,
  Collection,
  Image,
  Product,
  ProductSummary,
  ProductVariant,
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

  return {
    id: String(raw.id),
    handle: raw.handle,
    title,
    description: raw.description ?? '',
    descriptionHtml: raw.descriptionHtml ?? '',
    availableForSale: Boolean(raw.availableForSale),
    featuredImage: normalizeImage(raw.featuredImage, title),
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

  return {
    id: String(raw.id),
    handle: raw.handle,
    title,
    featuredImage: normalizeImage(raw.featuredImage, title),
    priceRange: {
      min: parseMoney(raw.priceRange?.minVariantPrice?.amount ?? '0', currency),
      max: parseMoney(raw.priceRange?.maxVariantPrice?.amount ?? '0', currency),
    },
    availableForSale: Boolean(raw.availableForSale),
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
    cost: {
      subtotal: parseMoney(raw.cost?.subtotalAmount?.amount ?? '0', currency),
      tax: raw.cost?.totalTaxAmount
        ? parseMoney(raw.cost.totalTaxAmount.amount, raw.cost.totalTaxAmount.currencyCode)
        : null,
      total: parseMoney(raw.cost?.totalAmount?.amount ?? '0', currency),
    },
  };
}
