import { deriveAttributes } from '@/lib/taxonomy';
import type { Collection, Product, ProductSummary, SizeChart } from './types';

/**
 * Development fixtures.
 *
 * Product names, prices, colourways and collection structure are REAL, read
 * from the brand's public Tokopedia storefront on 28 November 2026. That makes
 * the layout honest: the split chart is sized by real title lengths and real
 * rupiah amounts, not by invented ones that happen to fit.
 *
 * Everything else is synthetic and must be replaced before launch:
 *   - descriptions (the real listings were not readable)
 *   - size runs (not visible without opening each listing)
 *   - stock levels
 *   - every photograph
 *
 * Images are MIXED, and the distinction matters.
 *
 * PHOTOGRAPHS — five garments. Stills pulled from the brand's own product
 * video, which the client supplied: the 2-in-1 shorts in black and charcoal,
 * the grey panelled and white longsleeves, and the socks. Real frames of the
 * real garment.
 *
 * RENDERS — the other five. The storefront already builds these garments in
 * 3D for the stage, so the catalogue shows the same model rather than a blank
 * tile. They are labelled as renders everywhere they appear, because a render
 * is not a photograph and a shopper deciding on a cut deserves to know which
 * one they are looking at.
 *
 * WHICH SHORTS, AND WHY THEY MOVED. The footage shows a split-hem short in
 * black and in charcoal, and in both a longer compression liner is visible
 * under the outer short — which is what a 2-in-1 is. The stills were first
 * assigned to the 3" race shorts on colour alone; the liner is better evidence
 * than colour, so they now sit on the 2-in-1 products and the race shorts are
 * rendered at their 3" cut. The video never states an inseam, so if the client
 * says otherwise this is four filenames and nothing else.
 *
 * The 5" short, the half tight and the biker short are rendered from the
 * nearest garment in `components/stage/garments.ts` with its limbs scaled.
 * The shorts silhouette is evidenced by the footage; the two tights are the
 * standard shape of that garment type, not a photograph of Nimble's.
 */

/** Handles whose imagery is a photograph of the real garment. */
export const PHOTOGRAPHED_HANDLES = new Set([
  'agile-2in1-shorts-black',
  'agile-2in1-shorts-grey',
  'agile-longsleeve-tee-black-grey',
  'agile-longsleeve-tee-white-grey',
  'movn-socks',
]);

/** Handles whose imagery is a 3D render of the garment, labelled as one. */
export const RENDERED_HANDLES = new Set([
  'agile-3-race-shorts-black',
  'agile-3-race-shorts-grey',
  'movn-5-shorts-black',
  'thrive-half-tight-blue',
  'movn-biker-short-women-cream',
]);

export const FIXTURES_ARE_SYNTHETIC = true;

function image(slug: string, alt: string) {
  return { url: `/fixtures/${slug}.jpg`, altText: alt, width: 1000, height: 1250 };
}

function idr(amount: number) {
  return { amount, currencyCode: 'IDR' };
}

/**
 * The brand's care copy, read from its own Shopee listings. Identical across
 * products, so it lives once here. In Shopify it belongs in the `nimble.care`
 * metafield, set per product.
 */
const CARE_ID = [
  'Tidak disarankan dimasukkan ke dalam mesin cuci atau disikat kasar.',
  'Pencucian hanya dengan hand wash, tidak dicampur dengan pakaian warna lain.',
  'Dilarang disetrika.',
];

/** The brand states this tolerance on every listing. */
const TOLERANCE = '±1–3 cm';

/** Measured chart from the Agile 3" Race Shorts listing. Real numbers. */
const RACE_SHORT_CHART: SizeChart = {
  columns: ['Lebar', 'Panjang Bawahan'],
  unit: 'cm',
  rows: [
    { size: 'XS', measurements: { Lebar: 34, 'Panjang Bawahan': 25 } },
    { size: 'S', measurements: { Lebar: 35, 'Panjang Bawahan': 26 } },
    { size: 'M', measurements: { Lebar: 38, 'Panjang Bawahan': 29 } },
    { size: 'L', measurements: { Lebar: 41, 'Panjang Bawahan': 32 } },
    { size: 'XL', measurements: { Lebar: 43, 'Panjang Bawahan': 34 } },
  ],
  tolerance: TOLERANCE,
};

interface FixtureSeed {
  handle: string;
  title: string;
  description: string;
  price: number;
  tags: string[];
  productType: string;
  sizes: string[];
  color: string;
  colorCode: string;
  skuCategory: string;
  skuSeries: string;
  fabric?: string;
  composition?: string;
  sizeChart?: SizeChart;
  /** Null stock means Shopify is not tracking it, which is not the same as zero. */
  stock?: number;
}

/**
 * Note how different these titles are from the marketplace ones. Tokopedia
 * lists the first item as:
 *
 *   "NIMBLE Running - Agile 3" Race Shorts Black 2.0 - Unisex - Celana Pendek Olahraga"
 *
 * That is marketplace SEO, and Desty will keep rewriting it. It is the concrete
 * reason facets are read from tags and SKUs rather than parsed out of a title.
 * See docs/TAXONOMY.md.
 */
const SEEDS: FixtureSeed[] = [
  {
    handle: 'agile-3-race-shorts-black',
    title: 'Agile 3" Race Shorts',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 375_000,
    tags: ['cat:shorts', 'gender:unisex', 'inseam:3', 'use:race', 'color:black', 'series:agile'],
    productType: 'Shorts',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    color: 'Black',
    colorCode: 'BLK',
    skuCategory: 'SHT',
    skuSeries: 'AGL3',
    fabric: 'Parasut, recycled polyester',
    sizeChart: RACE_SHORT_CHART,
    stock: 11,
  },
  {
    handle: 'agile-3-race-shorts-grey',
    title: 'Agile 3" Race Shorts',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 375_000,
    tags: ['cat:shorts', 'gender:unisex', 'inseam:3', 'use:race', 'color:grey', 'series:agile'],
    productType: 'Shorts',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    color: 'Grey',
    colorCode: 'GRY',
    skuCategory: 'SHT',
    skuSeries: 'AGL3',
    fabric: 'Parasut, recycled polyester',
    sizeChart: RACE_SHORT_CHART,
  },
  {
    handle: 'agile-2in1-shorts-black',
    title: 'Agile 2in1 Shorts',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 399_000,
    tags: ['cat:shorts', 'gender:unisex', 'use:race', 'color:black', 'series:agile'],
    productType: 'Shorts',
    sizes: ['S', 'M', 'L', 'XL'],
    color: 'Black',
    colorCode: 'BLK',
    skuCategory: 'SHT',
    skuSeries: 'AGL2',
  },
  {
    handle: 'agile-2in1-shorts-grey',
    title: 'Agile 2in1 Shorts',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 399_000,
    tags: ['cat:shorts', 'gender:unisex', 'use:race', 'color:grey', 'series:agile'],
    productType: 'Shorts',
    sizes: ['S', 'M', 'L', 'XL'],
    color: 'Grey',
    colorCode: 'GRY',
    skuCategory: 'SHT',
    skuSeries: 'AGL2',
  },
  {
    handle: 'agile-longsleeve-tee-black-grey',
    title: 'Agile Longsleeve Tee',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 349_000,
    tags: ['cat:long-sleeve', 'gender:unisex', 'use:training', 'color:black', 'series:agile'],
    productType: 'Long Sleeve',
    sizes: ['S', 'M', 'L', 'XL'],
    color: 'Black Grey',
    colorCode: 'BKG',
    skuCategory: 'LSV',
    skuSeries: 'AGL',
  },
  {
    handle: 'agile-longsleeve-tee-white-grey',
    title: 'Agile Longsleeve Tee',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 349_000,
    tags: ['cat:long-sleeve', 'gender:unisex', 'use:training', 'color:white', 'series:agile'],
    productType: 'Long Sleeve',
    sizes: ['S', 'M', 'L', 'XL'],
    color: 'White Grey',
    colorCode: 'WHG',
    skuCategory: 'LSV',
    skuSeries: 'AGL',
  },
  {
    handle: 'movn-5-shorts-black',
    title: 'Movn 5" Shorts',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 369_000,
    tags: ['cat:shorts', 'gender:unisex', 'inseam:5', 'use:training', 'color:black', 'series:movn'],
    productType: 'Shorts',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    colorCode: 'BLK',
    skuCategory: 'SHT',
    skuSeries: 'MOV5',
  },
  {
    handle: 'movn-biker-short-women-cream',
    title: 'Movn Biker Short',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 350_000,
    tags: ['cat:tights', 'gender:womens', 'use:training', 'color:cream', 'series:movn'],
    productType: 'Tights',
    sizes: ['XS', 'S', 'M'],
    color: 'Cream',
    colorCode: 'CRM',
    skuCategory: 'TGT',
    skuSeries: 'MOVB',
    fabric: 'Dry Fit, Parasut, Poliester',
    composition: '80% Nylon, 20% Spandex',
    stock: 2,
  },
  {
    handle: 'movn-socks',
    title: 'Movn Socks',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 135_000,
    tags: ['cat:socks', 'gender:unisex', 'use:training', 'color:white', 'series:movn'],
    productType: 'Socks',
    sizes: ['S', 'M', 'L'],
    color: 'White',
    colorCode: 'WHT',
    skuCategory: 'SCK',
    skuSeries: 'MOV',
  },
  {
    handle: 'thrive-half-tight-blue',
    title: 'Thrive Half Tight',
    description: 'Placeholder copy. Replace with the real product description before launch.',
    price: 475_000,
    tags: ['cat:tights', 'gender:unisex', 'use:training', 'color:blue', 'series:thrive'],
    productType: 'Tights',
    sizes: ['S', 'M', 'L', 'XL'],
    color: 'Blue',
    colorCode: 'BLU',
    skuCategory: 'TGT',
    skuSeries: 'THRH',
  },
];

function buildProduct(seed: FixtureSeed): Product {
  const variants = seed.sizes.map((size, index) => ({
    id: `gid://shopify/ProductVariant/fixture-${seed.handle}-${size}`,
    sku: `NMB-${seed.skuCategory}-${seed.skuSeries}-${seed.colorCode}-${size}`,
    title: size,
    // One size deliberately sold out so empty and disabled states are exercised.
    // One size is deliberately sold out so the disabled state is exercised.
    availableForSale: !(index === 1 && seed.sizes.length > 3),
    quantityAvailable:
      index === 1 && seed.sizes.length > 3
        ? 0
        : Math.max(1, Math.floor((seed.stock ?? 12) / seed.sizes.length)),
    price: idr(seed.price),
    compareAtPrice: null,
    selectedOptions: [
      { name: 'Size', value: size },
      { name: 'Colour', value: seed.color },
    ],
    image: null,
  }));

  // Alt text says which kind of image it is. A screen reader user told
  // "Agile 3\" Race Shorts in Black" has no way to know whether they are being
  // described a photograph or a model of one, and that is exactly the
  // distinction a sighted shopper gets for free from the caption.
  const photographed = PHOTOGRAPHED_HANDLES.has(seed.handle);
  const images = photographed
    ? [
        image(seed.handle, `${seed.title} in ${seed.color}, worn`),
        image(`${seed.handle}-detail`, `${seed.title} — hem, logo and side split in close-up`),
      ]
    : [
        image(seed.handle, `3D render of ${seed.title} in ${seed.color} — not a photograph`),
        image(`${seed.handle}-detail`, `3D render of ${seed.title}, turned — not a photograph`),
      ];

  return {
    id: `gid://shopify/Product/fixture-${seed.handle}`,
    handle: seed.handle,
    title: seed.title,
    description: seed.description,
    descriptionHtml: `<p>${seed.description}</p>`,
    availableForSale: variants.some((v) => v.availableForSale),
    featuredImage: images[0] ?? null,
    imagery: photographed ? 'photograph' : 'render',
    images,
    options: [
      {
        id: `gid://shopify/ProductOption/fixture-${seed.handle}-size`,
        name: 'Size',
        values: seed.sizes,
      },
      {
        id: `gid://shopify/ProductOption/fixture-${seed.handle}-colour`,
        name: 'Colour',
        values: [seed.color],
      },
    ],
    variants,
    priceRange: { min: idr(seed.price), max: idr(seed.price) },
    tags: seed.tags,
    productType: seed.productType,
    fabric: seed.fabric ?? null,
    composition: seed.composition ?? null,
    care: CARE_ID,
    sizeChart: seed.sizeChart ?? null,
    attributes: deriveAttributes({
      tags: seed.tags,
      productType: seed.productType,
      skus: variants.map((v) => v.sku),
    }),
    updatedAt: '2026-11-28T00:00:00.000Z',
    seo: {
      title: `${seed.title} — ${seed.color} — NIMBLE Running`,
      description: seed.description.slice(0, 155),
    },
  };
}

export const fixtureProducts: Product[] = SEEDS.map(buildProduct);

/**
 * Publish dates for the fixtures.
 *
 * Spread across the New window deliberately: with one date every product is
 * either in the New collection or none is, and the collection is never seen
 * doing its job before the real store is connected.
 */
const PUBLISHED_AT: Record<string, string> = {
  'agile-3-race-shorts-black': '2026-11-20T00:00:00.000Z',
  'agile-3-race-shorts-grey': '2026-11-20T00:00:00.000Z',
  'thrive-half-tight-blue': '2026-11-05T00:00:00.000Z',
};
const DEFAULT_PUBLISHED_AT = '2026-04-01T00:00:00.000Z';

export const fixtureProductSummaries: ProductSummary[] = fixtureProducts.map((product) => ({
  id: product.id,
  handle: product.handle,
  title: product.title,
  featuredImage: product.featuredImage,
  imagery: product.imagery,
  priceRange: product.priceRange,
  // No fixture is discounted: NIMBLE's listings show no struck-through prices,
  // and inventing one would put a fake markdown in front of the client.
  compareAtPrice: null,
  availableForSale: product.availableForSale,
  publishedAt: PUBLISHED_AT[product.handle] ?? DEFAULT_PUBLISHED_AT,
  tags: product.tags,
  attributes: product.attributes,
}));

/**
 * The brand's own three collections, as they appear on its Tokopedia shop:
 * Agile, MOVN and Thrive. Treating these as collections rather than inventing
 * seasonal ones keeps the site's structure matching how the brand already
 * thinks about its range.
 */
export const fixtureCollections: Collection[] = [
  {
    id: 'gid://shopify/Collection/fixture-agile',
    handle: 'agile',
    title: 'Agile Collection',
    description: 'Placeholder copy. The race line.',
    image: null,
    seo: { title: 'Agile Collection — NIMBLE Running', description: 'Race-cut kit.' },
  },
  {
    id: 'gid://shopify/Collection/fixture-movn',
    handle: 'movn',
    title: 'MOVN Collection',
    description: 'Placeholder copy. The everyday line.',
    image: null,
    seo: { title: 'MOVN Collection — NIMBLE Running', description: 'Everyday training kit.' },
  },
  {
    id: 'gid://shopify/Collection/fixture-thrive',
    handle: 'thrive',
    title: 'Thrive Collection',
    description: 'Placeholder copy. Tights and longer cuts.',
    image: null,
    seo: { title: 'Thrive Collection — NIMBLE Running', description: 'Tights.' },
  },
];

export function findFixtureProduct(handle: string): Product | null {
  return fixtureProducts.find((product) => product.handle === handle) ?? null;
}

export function findFixtureCollection(handle: string): Collection | null {
  return fixtureCollections.find((collection) => collection.handle === handle) ?? null;
}
