# Working with Shopify here

The reference you asked for. Read this before touching `lib/shopify`.

## Setup, once the store exists

1. Shopify admin → Settings → Apps and sales channels → Develop apps →
   Create an app.
2. Configure **Storefront API** scopes. Read-only is enough:
   `unauthenticated_read_product_listings`,
   `unauthenticated_read_product_inventory`,
   `unauthenticated_write_checkouts`, `unauthenticated_read_checkouts`.
3. Install the app, copy the Storefront API access token into
   `SHOPIFY_STOREFRONT_TOKEN`.
4. Set `SHOPIFY_STORE_DOMAIN` to the bare `*.myshopify.com` domain. No protocol,
   no trailing slash — `env.ts` rejects both.
5. Webhooks → create subscriptions for `products/update`, `products/create`,
   `products/delete`, `collections/update`, `inventory_levels/update`, pointing
   at `https://<site>/api/webhooks/shopify`. Copy the signing secret into
   `SHOPIFY_WEBHOOK_SECRET`.

Do **not** create an Admin API token unless something forces it. See
SECURITY.md.

## Things that bite

**`userErrors` returns HTTP 200.** Every cart mutation can fail with a perfectly
successful HTTP response. A sold-out variant, an invalid quantity, an expired
cart — all arrive in `userErrors` with a 200 status. Code that only checks
`response.ok` will silently drop a customer's add-to-cart. This is the single
most common headless Shopify bug.

**Money is a decimal string.** `"375000.0"`, not a number, and not minor units.
IDR has no practical subunit, so `Intl` will render `Rp375.000,00` unless told
otherwise. Everything goes through `lib/money.ts`. Never format a price inline.

**Carts expire.** Roughly 10 days idle. A stale cart ID returns null, not an
error. Handle it by creating a new cart rather than showing a crash.

**`quantityAvailable` is often null.** It is null when inventory tracking is off
for a variant, which is not the same as zero. Treat null as "unknown, allow the
purchase" and let checkout be the authority.

**Option values are objects.** `optionValues` returns `{ name }`, not strings.
`normalize.ts` flattens this.

**The API version is quarterly and breaking.** It is pinned in
`SHOPIFY_API_VERSION`. Bump it deliberately, read the changelog, run the tests.
Leaving it unpinned means Shopify decides when your site breaks.

**`availableForSale` on a product is an OR across variants.** A product is
"available" if any size is in stock. Check the variant for the real answer.

## Caching

Every read passes a cache tag:

| Tag                   | Dropped by                       |
| --------------------- | -------------------------------- |
| `products`            | any product or inventory webhook |
| `product:<handle>`    | that product's webhook           |
| `collections`         | any collection webhook           |
| `collection:<handle>` | that collection's webhook        |

Next 16 requires an expiry profile as `revalidateTag`'s second argument.
`{ expire: 0 }` means rebuild on next request, which is what a stock change
needs.

Product reads use a 300-second TTL as a floor for missed webhooks. Do not raise
it without thinking about the oversell window.

## Rate limits

The Storefront API is cost-based, not request-count-based. Deeply nested queries
cost more. If throttling appears, the fix is usually a smaller selection set,
not fewer requests. `client.ts` already retries 429 with exponential backoff.

## Fixture mode

With no store configured, every function in `lib/shopify/index.ts` returns
fixture data instead of calling out. This is not a mock layer bolted on for
tests — it is how the site runs today, before the store exists.

When you add a function to the public API, add its fixture branch in the same
commit. A function that throws without a store breaks local development for
everyone.

All fixture data is synthetic and marked as such. Two product names and prices
came from the brand's public Tokopedia listing; everything else is invented and
must be replaced before launch.

## Conventions

- Nothing outside `lib/shopify` imports `client.ts`, `queries.ts`, `mutations.ts`
  or `fixtures.ts`.
- Shopify's types never leave the folder. Normalise at the boundary.
- GraphQL documents live in `queries.ts` and `mutations.ts`, nowhere else, so the
  full API surface is reviewable in one read.
- Select fields explicitly. No wildcard fragments — they inflate response cost
  and hide schema changes.
