# Taxonomy

## The constraint that shapes everything

Desty is the stock master. It syncs to Shopify, Shopee and Tokopedia, and it
matches products **by SKU**.

That has a consequence most Shopify taxonomies ignore: anything Desty can
overwrite is unsafe to derive meaning from.

- **Titles get rewritten.** Marketplace SEO wants
  `NIMBLE Running - Agile 3" Race Shorts Black 2.0 - Unisex - Celana Pendek Olahraga`.
  A parser reading category out of that title breaks the first time someone
  A/B tests the listing.
- **Descriptions get localised** per channel.
- **Collections do not exist** on Shopee or Tokopedia, so they cannot round-trip.

So facets come from two places Desty does not touch: **namespaced tags** and
**the SKU itself**.

## SKU convention

```
NMB  -  SHT  -  AGL3  -  BLK  -  M
 │       │       │       │       │
 │       │       │       │       └─ Size
 │       │       │       └───────── Colour code
 │       │       └───────────────── Series + optional inseam in inches
 │       └───────────────────────── Category code
 └───────────────────────────────── Brand
```

The inseam lives in the SKU because this brand already names shorts that way —
`Agile 3"`, `Movn 5"` — and runners shop by it.

Category codes: `SHT` shorts, `TGT` tights, `SGL` singlet, `TEE` tee,
`LSV` long sleeve, `JKT` jacket, `SCK` socks, `CAP` cap, `ACC` accessories.

Rules:

- A SKU is permanent. Never recycle one for a different product.
- A colour change is a new SKU, not an edit.
- A revision (`2.0`) is a new SKU and usually a new handle.

## Tags

Namespaced `namespace:value`, lowercase, no spaces.

| Namespace | Values                         | Required          |
| --------- | ------------------------------ | ----------------- |
| `cat`     | A category slug                | Yes               |
| `gender`  | `unisex`, `mens`, `womens`     | Yes               |
| `use`     | `race`, `training`, `recovery` | No                |
| `inseam`  | Integer inches                 | Shorts and tights |
| `color`   | Colour family slug             | No                |
| `series`  | Series slug                    | No                |

Unknown namespaces are ignored rather than treated as errors. That is
deliberate: marketplace tooling adds its own tags (`shopee:promo` and similar)
and those must not pollute the facets.

## Resolution order

1. Namespaced tags win.
2. The SKU fills gaps.
3. Anything still missing is `null`, and the product renders — it just does not
   appear in that filter.

When a tag and the SKU disagree, `auditProduct` reports it as an error rather
than quietly picking one. Two sources of truth that silently resolve is how a
catalogue rots.

## URLs

```
/                         Homepage
/shop                     Everything
/shop/[category]          /shop/shorts
/shop/[category]/[facet]  /shop/shorts/race
/products/[handle]        /products/agile-3-race-shorts-black
/collections/[handle]     Editorial groupings, curated in Shopify
/track                    Order tracking
```

Category and collection are kept apart on purpose. A category is a permanent
fact about a garment; a collection is a merchandising decision that changes
seasonally. Collapsing them means every campaign leaves dead URLs behind.

Renamed slugs go in `CATEGORY_ALIASES` in `lib/taxonomy.ts`, which drives a
permanent redirect. Nothing a customer bookmarked should ever 404.

## Size ordering

Sizes sort by `SIZE_ORDER`, never alphabetically. `L, M, S, XL` is a bug that
ships to production more often than it should. Unknown sizes sort last in their
input order, so `OS` on a cap does not break the list.

## Metafields

Namespace `nimble`:

| Key            | Type                  | Use                        |
| -------------- | --------------------- | -------------------------- |
| `fabric`       | single_line_text      | Composition                |
| `weight_grams` | number_integer        | Weight at size M           |
| `features`     | list.single_line_text | Pockets, reflective, liner |
| `size_chart`   | metaobject_reference  | Shared per category        |
| `care`         | multi_line_text       | Wash instructions          |

Metafields are for structured facts a customer looks up. Anything that needs to
filter goes in a tag.

## Keeping it honest

`auditProduct()` returns findings per product. Run it over the live catalogue in
CI once the store exists, and fail the build on `level: 'error'`. A merchandiser
typo should break a build, not quietly empty a filter page that nobody notices
for a month.

Findings it raises:

| Code                | Level   | Meaning                                               |
| ------------------- | ------- | ----------------------------------------------------- |
| `missing_category`  | error   | Unbrowsable, unfilterable                             |
| `category_conflict` | error   | Tag and SKU disagree                                  |
| `missing_gender`    | warning | Absent from gender filters                            |
| `legacy_sku`        | warning | Outside the convention, so **Desty will not sync it** |

`legacy_sku` matters most during migration. Products carried over from Shopee
and Tokopedia will have their old SKUs, and every one of those is a product
whose stock silently stops syncing.
