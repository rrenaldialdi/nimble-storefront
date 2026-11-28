# Architecture

## The shape

```
Browser  ──►  Next.js (Vercel)  ──►  Shopify Storefront API   (catalogue, cart)
   │                                        │
   │                                        └──►  Shopify Checkout  ──►  Xendit
   │                                                                       │
   └──►  /track  ──►  courier aggregator  ◄──  fulfilment ◄── Shopify ◄────┘

                     Desty  ──►  Shopify Admin (stock, by SKU)
                       ├──►  Shopee
                       └──►  Tokopedia
```

Four systems, each owning one thing:

| System  | Owns                                            | Does not own                       |
| ------- | ----------------------------------------------- | ---------------------------------- |
| Next.js | Presentation, routing, cart assembly            | Money, stock, orders               |
| Shopify | Catalogue, orders, checkout, fulfilment records | Stock levels, marketplace listings |
| Desty   | Stock across all channels                       | Anything customer-facing           |
| Xendit  | Taking payment                                  | Order state                        |

## Why Next.js and not a React SPA

An apparel store lives on organic search. A client-rendered SPA ships an empty
document to a crawler and hopes it comes back to execute JavaScript, which puts
every product page at the mercy of a rendering budget you do not control. Next's
server rendering makes each product page a real HTML document with real metadata
on first byte.

Three more things decided it:

- **Incremental revalidation.** Product pages are static until Desty changes
  stock, then one webhook drops exactly the affected cache tag. Nothing else
  rebuilds. An SPA would either hit the API on every view or serve stale stock.
- **Image handling.** Apparel is photographs. `next/image` does AVIF/WebP
  conversion, correct sizing and lazy loading without hand-rolling it.
- **Server-only secrets.** The webhook secret and tracking key never enter a
  bundle, because the code that reads them cannot be imported by a client
  component. In an SPA every secret needs a separate backend anyway.

The cost: an SPA is simpler to reason about, and Next.js has a real learning
curve around what runs where. For a store, the SEO argument wins on its own.

## Why headless rather than a Shopify theme

A theme would be faster to ship and would let the client edit the homepage
themselves. Headless was chosen because the homepage treatment asked for — a
scroll-driven product sequence — fights Liquid's section model, and because the
brand wants a front end that does not look like a configured theme.

The real cost of this choice, stated plainly: **the client loses the Shopify
theme editor.** Every content change goes through the repo. Budget for that, or
plan a CMS in phase two.

## Where the seams are

The app imports from `lib/shopify`'s index and nothing deeper. Inside that
folder, Shopify's response shapes get normalised into the domain types in
`types.ts` and never escape. Three things fall out of that:

1. The whole site renders from fixtures with no store configured, which is how
   it runs today.
2. Swapping Shopify-hosted checkout for a custom Xendit checkout later touches
   the cart module, not 40 components.
3. A Shopify schema change is a compile error in one file.

## Rendering strategy

| Route                         | Strategy                    | Revalidation                       |
| ----------------------------- | --------------------------- | ---------------------------------- |
| `/`                           | Static                      | Hourly, plus content webhook       |
| `/shop`, `/shop/[collection]` | Static                      | 5 min, plus product webhook        |
| `/products/[handle]`          | Static, generated at build  | 5 min, plus `product:<handle>` tag |
| `/cart`                       | Client, cart ID in a cookie | n/a                                |
| `/track`                      | Dynamic, never cached       | n/a                                |
| `/api/webhooks/*`             | Dynamic, Node runtime       | n/a                                |

Five minutes is the window where the site can show stock that Desty has already
changed. The webhook normally closes it in seconds; the TTL is the floor for
when a webhook is missed.

## Cart and checkout

The cart is a Shopify Cart object. We hold its ID in an `httpOnly` cookie and
rebuild state from the API, rather than mirroring lines in local storage where
they drift from real prices and stock.

Checkout is a top-level navigation to `cart.checkoutUrl`. Shopify owns that page
and Xendit is a payment method inside it. We hand off and the customer comes back
on the order status page.

What this buys: tax, discounts, fraud checks, abandoned-cart recovery, refunds
and order management, none of which we build or maintain.

What it costs: the checkout page is Shopify's, so branding stops at a logo and
colours, and the domain changes at the handoff unless Shopify's primary domain is
configured to match. Section 4 of `INTEGRATIONS.md` covers that.

## Directory layout

```
src/
  app/            Routes only. No business logic.
  components/     Presentational. Named by what they are, not where they sit.
  lib/
    shopify/      Commerce boundary. The only folder that knows Shopify exists.
    tracking/     Courier aggregator behind an interface.
    security/     HMAC verification, rate limiting.
    taxonomy.ts   Facets, SKU parsing, category resolution.
    money.ts      All currency formatting.
    env.ts        The environment contract.
docs/             This folder.
test/stubs/       Test doubles only.
```

A file goes in `lib` when it would still make sense without React.
