/**
 * Domain types for the storefront.
 *
 * These are deliberately NOT Shopify's types. Every Shopify response is
 * normalised into these shapes at the edge of `lib/shopify`, so the rest of the
 * app has no idea which commerce backend is behind it. That boundary is what
 * makes the Shopify-hosted checkout replaceable later without a rewrite, and
 * what lets the whole site render from fixtures before the store exists.
 */

export interface Money {
  /** Minor-unit-free integer amount. IDR has no subunit in practice, so 375000 means Rp375.000. */
  amount: number;
  /** ISO 4217, e.g. 'IDR'. */
  currencyCode: string;
}

export interface Image {
  url: string;
  altText: string;
  width: number;
  height: number;
}

/**
 * What a product's imagery actually is.
 *
 * A real store only ever has photographs, so this is 'photograph' for anything
 * coming from Shopify. It exists because the fixture catalogue currently shows
 * 3D renders for the garments the client has not photographed yet, and a
 * shopper deciding on a cut should not have to guess which they are looking
 * at. Saying so in the UI is cheap; letting someone believe a model is a
 * photograph is not.
 */
export type Imagery = 'photograph' | 'render';

/** A single selectable option value, e.g. Size = M. */
export interface SelectedOption {
  name: string;
  value: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  title: string;
  availableForSale: boolean;
  /** null when the store does not track inventory for this variant. */
  quantityAvailable: number | null;
  price: Money;
  /** Set only when the variant is discounted. */
  compareAtPrice: Money | null;
  selectedOptions: SelectedOption[];
  image: Image | null;
}

export interface ProductOption {
  id: string;
  name: string;
  values: string[];
}

/** One row of a garment's measurement table. */
export interface SizeChartRow {
  size: string;
  /** Column label -> measurement. Unit is carried on the chart, not per cell. */
  measurements: Record<string, number>;
}

/**
 * A garment's measurement table.
 *
 * Per product, not per category. The brand's own charts differ by cut — its
 * shorts are measured on width and leg length, which does not transfer to a
 * singlet — so a shared per-category chart would be wrong more often than right.
 */
export interface SizeChart {
  columns: string[];
  unit: 'cm';
  rows: SizeChartRow[];
  /** The brand states a production tolerance. Hiding it invites returns. */
  tolerance: string | null;
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  /** Plain-text description, safe to render directly. */
  description: string;
  /** Shopify-sanitised HTML. Only ever rendered through the sanitiser in `normalize.ts`. */
  descriptionHtml: string;
  availableForSale: boolean;
  featuredImage: Image | null;
  images: Image[];
  imagery: Imagery;
  options: ProductOption[];
  variants: ProductVariant[];
  priceRange: { min: Money; max: Money };
  tags: string[];
  productType: string;
  /** Structured attributes lifted out of tags and metafields. See lib/taxonomy.ts. */
  attributes: ProductAttributes;
  /** Fabric as the brand words it, e.g. 'Parasut, recycled polyester'. */
  fabric: string | null;
  /** Fibre breakdown, e.g. '80% Nylon, 20% Spandex'. */
  composition: string | null;
  /** Care instructions, one per line. */
  care: string[];
  sizeChart: SizeChart | null;
  updatedAt: string;
  seo: { title: string; description: string };
}

/**
 * Structured facets. Derived, never authored by hand in the frontend.
 * Everything here has to survive Desty overwriting the Shopify record, which is
 * why it is read from namespaced tags and metafields rather than from the title.
 */
export interface ProductAttributes {
  /** 'shorts' | 'singlet' | ... — see TAXONOMY.md. Null when untagged. */
  category: string | null;
  gender: 'unisex' | 'mens' | 'womens' | null;
  /** Inseam in inches, e.g. 3 or 5. NIMBLE names shorts this way. */
  inseamInches: number | null;
  /** 'race' | 'training' | 'recovery' | null */
  use: string | null;
  colorFamily: string | null;
  series: string | null;
}

export interface ProductSummary {
  id: string;
  handle: string;
  title: string;
  featuredImage: Image | null;
  imagery: Imagery;
  priceRange: { min: Money; max: Money };
  /** Set only when the product is discounted. Drives the Sale collection. */
  compareAtPrice: Money | null;
  availableForSale: boolean;
  /** ISO 8601. Drives the New collection, which is computed, never tagged. */
  publishedAt: string | null;
  /** Raw tags. The Back in Stock flag is read from these. */
  tags: string[];
  attributes: ProductAttributes;
}

export interface Collection {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: Image | null;
  seo: { title: string; description: string };
}

export interface CartLine {
  id: string;
  quantity: number;
  merchandise: {
    id: string;
    title: string;
    sku: string;
    image: Image | null;
    selectedOptions: SelectedOption[];
    product: { handle: string; title: string };
  };
  cost: { total: Money; amountPerQuantity: Money };
}

/**
 * A discount on the cart.
 *
 * `points` is set only when the discount came from the loyalty programme. A
 * manual promo code produces the same shape with `points: null`, which is what
 * lets the drawer show "500 points applied" for one and just the code for the
 * other without a second field to keep in sync.
 */
export interface CartDiscount {
  code: string;
  amount: Money;
  points: number | null;
}

export interface Cart {
  id: string;
  /** Shopify-hosted checkout URL. Opaque to us — we only ever navigate to it. */
  checkoutUrl: string;
  totalQuantity: number;
  lines: CartLine[];
  /** Null when nothing is applied. See CartDiscount. */
  discount: CartDiscount | null;
  cost: {
    subtotal: Money;
    /** null until an address is known; Shopify calculates it at checkout. */
    tax: Money | null;
    total: Money;
  };
}

export interface Page<T> {
  items: T[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}

/** Thrown for any failure inside lib/shopify. Carries no upstream response body. */
export class StorefrontError extends Error {
  readonly code: StorefrontErrorCode;
  readonly status: number | undefined;

  constructor(code: StorefrontErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'StorefrontError';
    this.code = code;
    this.status = status;
  }
}

export type StorefrontErrorCode =
  | 'not_configured'
  | 'network'
  | 'graphql'
  | 'not_found'
  | 'rate_limited'
  | 'invalid_response';
