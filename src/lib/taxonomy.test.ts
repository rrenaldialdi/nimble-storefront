import { describe, expect, it } from 'vitest';

import {
  auditProduct,
  compareSizes,
  deriveAttributes,
  parseSku,
  parseTag,
  resolveCategorySlug,
} from './taxonomy';

describe('parseTag', () => {
  it('splits a namespaced tag', () => {
    expect(parseTag('cat:shorts')).toEqual(['cat', 'shorts']);
  });

  it('lowercases and trims', () => {
    expect(parseTag(' CAT : Shorts ')).toEqual(['cat', 'shorts']);
  });

  it('ignores unnamespaced tags', () => {
    expect(parseTag('bestseller')).toBeNull();
  });

  it('ignores unknown namespaces so marketplace tags cannot pollute facets', () => {
    expect(parseTag('shopee:promo')).toBeNull();
  });

  it('rejects an empty value', () => {
    expect(parseTag('cat:')).toBeNull();
  });
});

describe('parseSku', () => {
  it('parses the NIMBLE convention with an inseam', () => {
    expect(parseSku('NMB-SHT-AGL3-BLK-M')).toEqual({
      brand: 'NMB',
      category: 'shorts',
      series: 'agl',
      inseamInches: 3,
      colorCode: 'BLK',
      size: 'M',
    });
  });

  it('parses a SKU with no inseam', () => {
    expect(parseSku('NMB-CAP-SPL-BLK-OS')?.inseamInches).toBeNull();
  });

  it('returns null for a legacy marketplace SKU', () => {
    expect(parseSku('AGILE3-BLACK-M')).toBeNull();
  });
});

describe('deriveAttributes', () => {
  it('prefers tags over the SKU', () => {
    const attributes = deriveAttributes({
      tags: ['cat:singlet', 'gender:unisex', 'inseam:7'],
      skus: ['NMB-SHT-AGL3-BLK-M'],
    });
    expect(attributes.category).toBe('singlet');
    expect(attributes.inseamInches).toBe(7);
  });

  it('falls back to the SKU for category and series when tags are missing', () => {
    const attributes = deriveAttributes({ tags: [], skus: ['NMB-SHT-AGL3-BLK-M'] });
    expect(attributes.category).toBe('shorts');
    expect(attributes.series).toBe('agl');
  });

  it('never reads an inseam out of the SKU', () => {
    // 'AGL2' is the Agile 2-in-1 short. Its "2" is a construction, not inches.
    const attributes = deriveAttributes({ tags: ['cat:shorts'], skus: ['NMB-SHT-AGL2-BLK-M'] });
    expect(attributes.inseamInches).toBeNull();
  });

  it('takes the inseam only from the tag', () => {
    const attributes = deriveAttributes({ tags: ['inseam:5'], skus: ['NMB-SHT-AGL3-BLK-M'] });
    expect(attributes.inseamInches).toBe(5);
  });

  it('resolves an aliased category tag', () => {
    expect(deriveAttributes({ tags: ['cat:race-shorts'], skus: [] }).category).toBe('shorts');
  });

  it('never throws on a completely untagged product', () => {
    const attributes = deriveAttributes({ tags: [], skus: [] });
    expect(attributes.category).toBeNull();
    expect(attributes.gender).toBeNull();
  });

  it('rejects a gender value outside the allowed set', () => {
    expect(deriveAttributes({ tags: ['gender:men'], skus: [] }).gender).toBeNull();
  });
});

describe('compareSizes', () => {
  it('sorts apparel sizes by body order, not alphabetically', () => {
    expect(['XL', 'S', 'M', 'L'].sort(compareSizes)).toEqual(['S', 'M', 'L', 'XL']);
  });

  it('pushes unknown sizes to the end', () => {
    expect(['OS', 'M', 'S'].sort(compareSizes)).toEqual(['S', 'M', 'OS']);
  });
});

describe('auditProduct', () => {
  it('passes a well-formed product', () => {
    const findings = auditProduct({
      handle: 'agile-3',
      tags: ['cat:shorts', 'gender:unisex', 'inseam:3'],
      skus: ['NMB-SHT-AGL3-BLK-M'],
    });
    expect(findings).toHaveLength(0);
  });

  it('flags shorts with no inseam tag, which is the filter runners reach for', () => {
    const findings = auditProduct({
      handle: 'agile-2in1',
      tags: ['cat:shorts', 'gender:unisex'],
      skus: ['NMB-SHT-AGL2-BLK-M'],
    });
    expect(findings.some((f) => f.code === 'missing_inseam')).toBe(true);
  });

  it('flags a product with no category at all', () => {
    const findings = auditProduct({ handle: 'mystery', tags: [], skus: [] });
    expect(findings.some((f) => f.code === 'missing_category' && f.level === 'error')).toBe(true);
  });

  it('flags a SKU that Desty will not be able to match', () => {
    const findings = auditProduct({
      handle: 'legacy',
      tags: ['cat:shorts', 'gender:unisex', 'inseam:3'],
      skus: ['AGILE3-BLACK-M'],
    });
    expect(findings.some((f) => f.code === 'legacy_sku')).toBe(true);
  });

  it('flags a tag that disagrees with the SKU rather than silently picking one', () => {
    const findings = auditProduct({
      handle: 'conflicted',
      tags: ['cat:singlet', 'gender:unisex', 'inseam:3'],
      skus: ['NMB-SHT-AGL3-BLK-M'],
    });
    expect(findings.some((f) => f.code === 'category_conflict' && f.level === 'error')).toBe(true);
  });
});

describe('resolveCategorySlug', () => {
  it('resolves a canonical slug', () => {
    expect(resolveCategorySlug('shorts')).toBe('shorts');
  });

  it('resolves an alias so old links redirect instead of 404ing', () => {
    expect(resolveCategorySlug('celana-pendek')).toBe('shorts');
  });

  it('returns null for an unknown slug', () => {
    expect(resolveCategorySlug('sepatu')).toBeNull();
  });
});
