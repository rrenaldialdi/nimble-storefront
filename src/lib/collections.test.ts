import { describe, expect, it } from 'vitest';

import {
  BACK_IN_STOCK_TAG,
  CATEGORY_GROUP,
  NEW_FOR_DAYS,
  categoriesInGroup,
  groupOf,
  isBackInStock,
  isNew,
  isOnSale,
  matchesFilter,
} from './collections';
import { CATEGORIES, type CategorySlug } from './taxonomy';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-11-28T00:00:00Z');

function summary(attributes: Partial<{ category: string | null; gender: string | null }>) {
  return {
    attributes: {
      category: null,
      gender: null,
      inseamInches: null,
      use: null,
      colorFamily: null,
      series: null,
      ...attributes,
    },
  } as Parameters<typeof matchesFilter>[0];
}

describe('CATEGORY_GROUP', () => {
  it('places every category, so none can vanish from the menus', () => {
    for (const slug of Object.keys(CATEGORIES) as CategorySlug[]) {
      expect(CATEGORY_GROUP[slug]).toBeDefined();
    }
  });

  it('puts garments on the right half of the body', () => {
    expect(groupOf('shorts')).toBe('bottom');
    expect(groupOf('tights')).toBe('bottom');
    expect(groupOf('long-sleeve')).toBe('top');
    expect(groupOf('socks')).toBe('accessories');
  });

  it('returns no group for an unknown or missing tag rather than throwing', () => {
    expect(groupOf('hoodie')).toBeNull();
    expect(groupOf(null)).toBeNull();
  });

  it('lists the categories in a group', () => {
    expect(categoriesInGroup('bottom')).toEqual(['shorts', 'tights']);
    expect(categoriesInGroup('accessories')).toContain('cap');
  });
});

describe('isNew', () => {
  it('counts a recent publish and forgets an old one without anyone removing a tag', () => {
    const recent = new Date(NOW.getTime() - 3 * DAY).toISOString();
    const stale = new Date(NOW.getTime() - (NEW_FOR_DAYS + 5) * DAY).toISOString();
    expect(isNew({ publishedAt: recent }, NOW)).toBe(true);
    expect(isNew({ publishedAt: stale }, NOW)).toBe(false);
  });

  it('does not count a future publish date', () => {
    const scheduled = new Date(NOW.getTime() + 5 * DAY).toISOString();
    expect(isNew({ publishedAt: scheduled }, NOW)).toBe(false);
  });

  it('says no when the date is missing or unparseable', () => {
    expect(isNew({ publishedAt: null }, NOW)).toBe(false);
    expect(isNew({ publishedAt: 'segera' }, NOW)).toBe(false);
  });
});

describe('isOnSale', () => {
  it('reads the price, so the badge and the checkout cannot disagree', () => {
    expect(isOnSale({ priceRange: { min: { amount: 300000 } }, compareAtPrice: { amount: 375000 } })).toBe(true);
    expect(isOnSale({ priceRange: { min: { amount: 375000 } }, compareAtPrice: { amount: 375000 } })).toBe(false);
    expect(isOnSale({ priceRange: { min: { amount: 375000 } }, compareAtPrice: null })).toBe(false);
  });
});

describe('isBackInStock', () => {
  it('needs the flag AND actual stock', () => {
    expect(isBackInStock({ tags: [BACK_IN_STOCK_TAG], availableForSale: true })).toBe(true);
    // The tag outlives the restock it described; a row that cannot be bought
    // is worse than no row.
    expect(isBackInStock({ tags: [BACK_IN_STOCK_TAG], availableForSale: false })).toBe(false);
    expect(isBackInStock({ tags: [], availableForSale: true })).toBe(false);
  });

  it('survives a product with no tags at all', () => {
    expect(isBackInStock({ availableForSale: true })).toBe(false);
  });
});

describe('matchesFilter', () => {
  it('filters by gender, group and category independently', () => {
    const mensShort = summary({ category: 'shorts', gender: 'mens' });
    expect(matchesFilter(mensShort, { gender: 'mens' })).toBe(true);
    expect(matchesFilter(mensShort, { gender: 'womens' })).toBe(false);
    expect(matchesFilter(mensShort, { group: 'bottom' })).toBe(true);
    expect(matchesFilter(mensShort, { group: 'top' })).toBe(false);
    expect(matchesFilter(mensShort, { category: 'tights' })).toBe(false);
  });

  it('does not fold unisex into the men and women menus', () => {
    // Whether a men's menu should also show unisex stock is a merchandising
    // call, and it belongs to whoever builds the menu — not hidden in here.
    const unisex = summary({ category: 'shorts', gender: 'unisex' });
    expect(matchesFilter(unisex, { gender: 'mens' })).toBe(false);
    expect(matchesFilter(unisex, { gender: 'unisex' })).toBe(true);
  });

  it('matches everything when no filter is given', () => {
    expect(matchesFilter(summary({}), {})).toBe(true);
  });
});
