import { deriveAttributes } from '@/lib/taxonomy';
import type { Collection, Product, ProductSummary } from './types';

/**
 * SYNTHETIC FIXTURE DATA — not the client's real catalogue.
 *
 * The store does not exist yet, so the whole site runs on this. Two product
 * names and their prices were read from the brand's public Tokopedia listing so
 * the shapes are realistic; every description, fabric note, size run and image
 * here is invented placeholder copy and must be replaced before launch.
 *
 * `npm run dev` with no SHOPIFY_* env vars serves these. Set the env vars and
 * they are never touched again — see `lib/shopify/index.ts`.
 */

export const FIXTURES_ARE_SYNTHETIC = true;

function image(slug: string, alt: string) {
  return { url: `/fixtures/${slug}.png`, altText: alt, width: 1200, height: 1500 };
}

function idr(amount: number) {
  return { amount, currencyCode: 'IDR' };
}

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
}

const SEEDS: FixtureSeed[] = [
  {
    handle: 'agile-3-race-shorts-black',
    title: 'Agile 3" Race Shorts',
    description:
      'Placeholder copy. Split-hem race short built for the last three kilometres, with a bonded waistband that does not fold over when you breathe hard.',
    price: 375_000,
    tags: ['cat:shorts', 'gender:unisex', 'inseam:3', 'use:race', 'color:black', 'series:agile'],
    productType: 'Shorts',
    sizes: ['S', 'M', 'L', 'XL'],
    color: 'Black',
    colorCode: 'BLK',
    skuCategory: 'SHT',
    skuSeries: 'AGL3',
  },
  {
    handle: 'movn-5-shorts-black',
    title: 'Movn 5" Shorts',
    description:
      'Placeholder copy. The everyday five-inch short. Liner, zip pocket, and enough give for a long easy effort without the fabric asking for attention.',
    price: 369_000,
    tags: ['cat:shorts', 'gender:unisex', 'inseam:5', 'use:training', 'color:black', 'series:movn'],
    productType: 'Shorts',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    colorCode: 'BLK',
    skuCategory: 'SHT',
    skuSeries: 'MOVN5',
  },
  {
    handle: 'course-singlet-bone',
    title: 'Course Singlet',
    description:
      'Placeholder copy. An open-knit racing singlet that moves air instead of holding it. Cut long enough to stay put under a race belt.',
    price: 329_000,
    tags: ['cat:singlet', 'gender:unisex', 'use:race', 'color:bone', 'series:course'],
    productType: 'Singlet',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    color: 'Bone',
    colorCode: 'BNE',
    skuCategory: 'SGL',
    skuSeries: 'CRS',
  },
  {
    handle: 'tempo-long-sleeve-slate',
    title: 'Tempo Long Sleeve',
    description:
      'Placeholder copy. A thin long sleeve for pre-dawn starts, with thumbholes and a back vent that opens once the pace settles.',
    price: 459_000,
    tags: ['cat:long-sleeve', 'gender:unisex', 'use:training', 'color:slate', 'series:tempo'],
    productType: 'Long Sleeve',
    sizes: ['S', 'M', 'L', 'XL'],
    color: 'Slate',
    colorCode: 'SLT',
    skuCategory: 'LSV',
    skuSeries: 'TMP',
  },
  {
    handle: 'split-cap-black',
    title: 'Split Cap',
    description:
      'Placeholder copy. An unstructured five-panel that packs flat into a shorts pocket and dries before you finish stretching.',
    price: 249_000,
    tags: ['cat:cap', 'gender:unisex', 'color:black', 'series:split'],
    productType: 'Cap',
    sizes: ['OS'],
    color: 'Black',
    colorCode: 'BLK',
    skuCategory: 'CAP',
    skuSeries: 'SPL',
  },
  {
    handle: 'distance-sock-crew-white',
    title: 'Distance Crew Sock',
    description:
      'Placeholder copy. A cushioned crew with a seamless toe, sold as a single pair because that is how they wear out.',
    price: 139_000,
    tags: ['cat:socks', 'gender:unisex', 'use:training', 'color:white', 'series:distance'],
    productType: 'Socks',
    sizes: ['S', 'M', 'L'],
    color: 'White',
    colorCode: 'WHT',
    skuCategory: 'SCK',
    skuSeries: 'DST',
  },
];

function buildProduct(seed: FixtureSeed): Product {
  const variants = seed.sizes.map((size, index) => ({
    id: `gid://shopify/ProductVariant/fixture-${seed.handle}-${size}`,
    sku: `NMB-${seed.skuCategory}-${seed.skuSeries}-${seed.colorCode}-${size}`,
    title: size,
    // One size deliberately sold out so empty and disabled states are exercised.
    availableForSale: !(index === 1 && seed.sizes.length > 3),
    quantityAvailable: index === 1 && seed.sizes.length > 3 ? 0 : 12 - index,
    price: idr(seed.price),
    compareAtPrice: null,
    selectedOptions: [
      { name: 'Size', value: size },
      { name: 'Colour', value: seed.color },
    ],
    image: null,
  }));

  const images = [
    image(seed.handle, `${seed.title} in ${seed.color}`),
    image(`${seed.handle}-detail`, `${seed.title} fabric detail`),
  ];

  return {
    id: `gid://shopify/Product/fixture-${seed.handle}`,
    handle: seed.handle,
    title: seed.title,
    description: seed.description,
    descriptionHtml: `<p>${seed.description}</p>`,
    availableForSale: variants.some((v) => v.availableForSale),
    featuredImage: images[0] ?? null,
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
    attributes: deriveAttributes({
      tags: seed.tags,
      productType: seed.productType,
      skus: variants.map((v) => v.sku),
    }),
    updatedAt: '2026-11-01T00:00:00.000Z',
    seo: {
      title: `${seed.title} — NIMBLE Running`,
      description: seed.description.slice(0, 155),
    },
  };
}

export const fixtureProducts: Product[] = SEEDS.map(buildProduct);

export const fixtureProductSummaries: ProductSummary[] = fixtureProducts.map((product) => ({
  id: product.id,
  handle: product.handle,
  title: product.title,
  featuredImage: product.featuredImage,
  priceRange: product.priceRange,
  availableForSale: product.availableForSale,
  attributes: product.attributes,
}));

export const fixtureCollections: Collection[] = [
  {
    id: 'gid://shopify/Collection/fixture-race-day',
    handle: 'race-day',
    title: 'Race Day',
    description: 'Placeholder copy. Everything cut for the day the clock matters.',
    image: null,
    seo: { title: 'Race Day — NIMBLE Running', description: 'Race-cut kit.' },
  },
  {
    id: 'gid://shopify/Collection/fixture-everyday-miles',
    handle: 'everyday-miles',
    title: 'Everyday Miles',
    description: 'Placeholder copy. The kit that gets worn four times a week.',
    image: null,
    seo: { title: 'Everyday Miles — NIMBLE Running', description: 'Training kit.' },
  },
];

export function findFixtureProduct(handle: string): Product | null {
  return fixtureProducts.find((product) => product.handle === handle) ?? null;
}

export function findFixtureCollection(handle: string): Collection | null {
  return fixtureCollections.find((collection) => collection.handle === handle) ?? null;
}
