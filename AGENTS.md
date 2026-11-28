# Agent and contributor guide

Read `docs/ARCHITECTURE.md` first. This file is the working rules.

## Before you commit

```bash
npm run verify   # typecheck + lint + tests + audit
npm run build    # catches server/client boundary violations nothing else does
```

Both must pass. The build is not optional — importing a server-only module into
a client component typechecks fine and fails only at build time.

## Boundaries

| Layer          | May import                        | Must not import                                          |
| -------------- | --------------------------------- | -------------------------------------------------------- |
| `app/`         | `components/`, `lib/` public APIs | `lib/shopify/client`, `queries`, `mutations`, `fixtures` |
| `components/`  | `lib/` public APIs                | Anything from `app/`                                     |
| `lib/shopify/` | Its own internals                 | Anything from `app/` or `components/`                    |

`app/` holds routes. Business logic that would still make sense without React
belongs in `lib/`.

## Server and client

Default to Server Components. Reach for `'use client'` only for interactivity —
variant selection, cart drawer, the scroll sequence.

Modules that read secrets import `server-only`. If a client component ever
imports one, the build fails. That is the point; do not work around it by
loosening the import.

## Rules worth stating

**Never format currency inline.** `lib/money.ts` exists because IDR breaks the
obvious approach. A single `toLocaleString` call elsewhere will render
`Rp375.000,00`.

**Never derive meaning from a product title.** Desty rewrites titles for
marketplace SEO. Facets come from namespaced tags and the SKU. See
`docs/TAXONOMY.md`.

**Always check `userErrors` on cart mutations.** They arrive with HTTP 200.

**Never hash a parsed body for signature verification.** Read raw text once,
verify, then parse. There is a test asserting this.

**Validate route params against the taxonomy** before passing them anywhere.
`resolveCategorySlug` returns null for unknown input, which should become a 404.

## Style

- TypeScript strict, including `noUncheckedIndexedAccess`. Array access is
  possibly-undefined, and that is deliberate.
- No `any` outside `normalize.ts`, where it is scoped and commented.
- Comments explain _why_. The code already says what.
- Name things after what they are, not where they live. `ProductCard`, not
  `HomeCard`.
- Prettier decides formatting. Do not argue with it in review.

## Tests

Vitest, colocated as `*.test.ts`. The bar is: anything with branching logic,
anything parsing external input, anything a security property rests on.

Currently covered: taxonomy derivation and auditing, money parsing and
formatting, HMAC verification. Not yet covered: cart mutations, tracking
normalisation, route handlers.

Test behaviour, not implementation. The money tests assert that IDR renders
without decimals, not that `Intl.NumberFormat` was called with particular
arguments.

## Adding a dependency

Ask first whether the platform already does it. Then pin it exactly — no
carets. Then run `npm audit`.

## Commits

Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
Scope when it helps: `feat(cart): persist cart id in httpOnly cookie`.

## Current state

The commerce spine is built and verified. The storefront UI is not — it is
waiting on a visual direction. `src/app/page.tsx` is a scaffold status page and
gets deleted when the real homepage lands.

Open work is tracked in `docs/ROADMAP.md`, and open security items at the bottom
of `docs/SECURITY.md`.
