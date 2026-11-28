# Roadmap

## Done

- Next.js 16 + TypeScript strict + Tailwind v4, exact-pinned dependencies
- Typed Shopify Storefront data layer, with fixture fallback so the site runs
  before the store exists
- Taxonomy: SKU parsing, namespaced tag facets, alias redirects, catalogue audit
- IDR-correct money handling
- Shopify webhook receiver with constant-time HMAC verification
- Security headers and CSP
- Courier tracking behind a swappable provider interface
- 43 tests, clean audit, green build

## Phase 1 — the shop works end to end

The point of this phase is that someone can buy something.

- [ ] Visual direction locked _(blocked on client)_
- [ ] Design system written to `DESIGN.md`
- [ ] Header, footer, navigation
- [ ] `/shop` and `/shop/[category]` with facet filtering
- [ ] Product page: gallery, variant picker, size guide, add to cart
- [ ] Cart drawer with optimistic updates
- [ ] Checkout handoff to Shopify
- [ ] Empty, loading, error and sold-out states
- [ ] `/track` order tracking
- [ ] Mobile pass at 360px — most Indonesian traffic is phone

## Phase 2 — the homepage earns attention

- [ ] Scroll-driven product sequence hero
- [ ] Editorial sections
- [ ] Lookbook
- [ ] Image sequence encoding pipeline

The sequence needs assets: one garment photographed on a turntable, roughly 36
to 60 frames, consistent lighting, transparent or flat background. Budget a
shoot. Without it the hero is a placeholder.

## Phase 3 — launch readiness

- [ ] CSP nonce, removing `'unsafe-inline'`
- [ ] Rate limiting on tracking and order lookup
- [ ] Order lookup via Customer Account API
- [ ] Sitemap, robots, structured data
- [ ] Lighthouse: LCP under 2.5s on a mid-range Android over 4G
- [ ] Analytics
- [ ] `robots.index` flipped on in `layout.tsx`
- [ ] Taxonomy audit wired into CI against the live catalogue
- [ ] Migrate repo to the Nimble organisation

## Blocked on answers

From `docs/INTEGRATIONS.md`:

1. Desty sync direction and latency — determines the oversell window
2. Shopify's third-party gateway transaction fee on the chosen plan
3. Whether GoPay and cards are available through Xendit on Shopify
4. Whether Desty can fulfil web orders, or a second shipping stack is needed
5. Refund behaviour for virtual-account and retail payments

## Deliberately not now

- CMS for editorial content. Revisit when the client asks to change copy without
  a deploy — which they will.
- Customer accounts. Guest checkout covers launch.
- Multi-currency. IDR only.
- Custom checkout. Only if Shopify's becomes a measured conversion problem, and
  the cost in `ARCHITECTURE.md` is accepted.
