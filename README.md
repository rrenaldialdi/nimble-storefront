# NIMBLE Running — storefront

Headless Shopify storefront. Next.js 16 (App Router), TypeScript, Tailwind v4.

Runs on synthetic fixture data with no configuration, so you can clone and start
before the Shopify store exists.

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Scripts

| Command          | What it does                                             |
| ---------------- | -------------------------------------------------------- |
| `npm run dev`    | Development server                                       |
| `npm run build`  | Production build. Catches server/client boundary errors. |
| `npm run verify` | Typecheck, lint, tests, dependency audit                 |
| `npm test`       | Vitest                                                   |

## Documentation

|                                      |                                                                        |
| ------------------------------------ | ---------------------------------------------------------------------- |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | System shape, why Next.js, why headless, rendering strategy            |
| [SHOPIFY](docs/SHOPIFY.md)           | Setup, the API's sharp edges, caching, conventions                     |
| [INTEGRATIONS](docs/INTEGRATIONS.md) | Desty, Xendit, couriers, domain — including what still needs verifying |
| [SECURITY](docs/SECURITY.md)         | Secret boundaries, webhook verification, CSP, open items               |
| [TAXONOMY](docs/TAXONOMY.md)         | SKU convention, tags, URLs, catalogue health                           |
| [ROADMAP](docs/ROADMAP.md)           | Phased delivery                                                        |
| [AGENTS](AGENTS.md)                  | Working rules for contributors and coding agents                       |

## State

The commerce spine is built and verified: typed Shopify data layer with fixture
fallback, taxonomy with SKU parsing and catalogue auditing, IDR-correct money
handling, signature-verified webhooks, security headers, 43 tests.

The storefront UI is not built. It is waiting on a visual direction — see
ROADMAP.

`src/app/page.tsx` is a scaffold status page, not the homepage. It gets deleted.

## Data

With no `SHOPIFY_*` environment variables set, every product you see is
synthetic placeholder data. Two product names and their prices were read from
the brand's public Tokopedia listing so the shapes are realistic. Descriptions,
sizes, colours and images are invented and must be replaced before launch.
