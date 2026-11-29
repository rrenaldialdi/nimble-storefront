# Security

## Threat model

A storefront is worth attacking for three reasons: the payment flow, the
customer data behind orders, and the traffic itself. This document covers what
is defended, how, and what is still open.

Payment card data never touches this application. Xendit handles it inside
Shopify's checkout, so PCI scope stays with them. That removes the largest class
of risk from the start and is a reason to think hard before building a custom
checkout.

## Secret boundaries

Two tiers, enforced mechanically rather than by convention:

**Public.** Anything prefixed `NEXT_PUBLIC_` is compiled into the browser
bundle. Treat it as published.

**Server-only.** Everything else. `lib/env.ts` exposes these through
`serverEnv()`, which throws if called in the browser, and the modules that read
them import `server-only`, which turns a bad import into a build failure rather
than a runtime leak.

| Secret                     | Tier             | If leaked                                                                                        |
| -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------ |
| `SHOPIFY_STOREFRONT_TOKEN` | Public by design | Low. Read-only, scoped to published storefront data.                                             |
| `SHOPIFY_WEBHOOK_SECRET`   | Server           | High. Lets an attacker forge cache invalidations.                                                |
| `TRACKING_API_KEY`         | Server           | Medium. Billable API abuse.                                                                      |
| `REVALIDATE_TOKEN`         | Server           | Medium. Cache-thrashing denial of service.                                                       |
| `SHOPIFY_CUSTOMER_CLIENT_ID` | Public by design | None. It travels in the authorization URL. Server-side only because nothing in the browser needs it. |
| `SHOPIFY_CUSTOMER_CLIENT_SECRET` | Server       | High. Lets an attacker complete an OAuth handshake as this storefront.                           |
| `SESSION_SECRET`           | Server           | **Critical.** Decrypts account session cookies, which carry live customer OAuth tokens. Rotating it signs everyone out, which is the correct response to any suspicion. |
| `SHOPIFY_ADMIN_TOKEN`      | Server           | **Critical.** Full store control. Used only by `lib/loyalty/discount.ts` to mint one discount code. Scope it to `write_discounts` and nothing else. |

Rotation: Shopify tokens rotate in the admin, Xendit keys in the Xendit
dashboard. Rotate on any team change and on any suspicion. Nothing in the app
caches a secret beyond process lifetime.

## Webhook verification

Both webhook endpoints are public URLs, so they verify before they act.

Two implementation details carry the weight, and both are commonly got wrong:

1. **Hash the raw body.** `await request.text()` once, verify, then parse.
   Parsing first and re-stringifying reorders keys and changes whitespace, so
   the digest never matches. There is a test for exactly this.
2. **Compare in constant time.** `timingSafeEqual`, never `===`. String
   comparison exits at the first differing byte, which leaks the signature one
   byte at a time to anyone patient enough to measure response times.

A valid signature from an unexpected shop domain is rejected too — that means
the secret is shared somewhere it should not be.

Unhandled topics return 200, not 400. Shopify retries non-2xx responses with
backoff, and an unrecognised topic is not an error worth a retry storm.

## Content Security Policy

Defined in `next.config.ts`, strict by default, with every allowance commented
with the reason it exists.

Current known weakness: `script-src` includes `'unsafe-inline'`, which Next's
inlined bootstrap script requires. This is the standard Next.js starting point
and it does weaken XSS defence. The upgrade path is a nonce generated in
middleware and threaded through — worth doing before launch, not worth blocking
the scaffold on.

`frame-ancestors 'none'` and `X-Frame-Options: DENY` are both set. The second is
redundant on modern browsers and costs nothing.

`images.remotePatterns` is an explicit allowlist. An open image config turns the
optimiser into an SSRF primitive and a bandwidth-theft endpoint, because it will
fetch whatever URL it is handed.

## Input handling

- No raw SQL and no ORM. All data comes through Shopify's GraphQL API with typed
  variables, so injection has no surface here.
- Product descriptions arrive as HTML from Shopify. Shopify sanitises on the way
  in, but treat the renderer as the last line: anything using
  `dangerouslySetInnerHTML` gets sanitised at the component and reviewed.
- Route parameters are validated against the taxonomy before use.
  `resolveCategorySlug` returns null for anything unrecognised, which becomes a
  404 rather than a passthrough to the API.

## Error handling

`StorefrontError` carries a code and never an upstream response body. Shopify's
GraphQL errors can name internal fields and schema details; those are logged
server-side and the client gets a generic message.

The webhook endpoint returns `Invalid signature` with no detail about which part
failed. A precise error tells an attacker what to fix.

## Still open

Tracked here rather than left implied:

- [ ] **CSP nonce** to remove `'unsafe-inline'` from `script-src`.
- [ ] **Rate limiting** on `/track` and any order-lookup route. Order number
      plus email is a weak credential pair and will be brute-forced if it is
      cheap to try. Needs a shared store — Vercel KV or Upstash — since in-memory
      counters do not survive serverless.
- [ ] **Order lookup design.** The Storefront API cannot read orders without
      customer authentication. Either use Shopify's Customer Account API, which
      is the correct answer, or look up via the Admin API behind strict rate
      limiting. The second means putting an Admin token in this app; do not do
      it without a deliberate decision.
- [ ] **Dependency scanning in CI.** `npm audit --audit-level=high` is in the
      `verify` script but is not yet a merge gate.
- [ ] **Bot protection** on cart creation, before launch.

## Dependency policy

Versions are pinned exactly, no carets. A client site should build the same way
in six months as it does today.

The scaffold was built on Next 16.4.6 because 15.5.4 carries CVE-2025-66478, a
CVSS 10.0 remote code execution in React Server Components. Audit is clean as of
28 November 2026. Re-run `npm audit` before every deploy.

Before adding a dependency: can the platform already do this? Most date,
formatting and fetching libraries in a Next project are replacing something the
runtime ships.
