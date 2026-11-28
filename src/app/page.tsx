import { hasLiveStore } from '@/lib/env';
import { formatMoneyRange } from '@/lib/money';
import { listProducts } from '@/lib/shopify';

/**
 * Scaffold status page.
 *
 * This is NOT the storefront homepage. It exists so the data layer, taxonomy
 * and formatting are visible and verifiable before a single brand decision is
 * made. It gets deleted the moment the real homepage lands.
 */

export default async function ScaffoldStatusPage() {
  const { items } = await listProducts({ first: 12 });
  const live = hasLiveStore();

  // A product with no derived category cannot be filtered or browsed, which is
  // the one taxonomy failure that is visible from a summary alone.
  const uncategorised = items.filter((product) => product.attributes.category === null);

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <header className="border-b border-[var(--color-line)] pb-8">
        <h1 className="text-[length:var(--text-step-2)] font-semibold tracking-tight">
          Storefront scaffold
        </h1>
        <p className="mt-3 max-w-[65ch] text-[length:var(--text-step-0)] leading-relaxed text-[var(--color-ink-muted)]">
          The commerce spine is wired and verifiable. Product data, money formatting and the
          taxonomy all resolve below. The storefront itself is waiting on a visual direction, so
          nothing here reflects the brand.
        </p>
      </header>

      <section className="mt-10">
        <h2 className="text-[length:var(--text-step-1)] font-semibold tracking-tight">
          Data source
        </h2>
        <dl className="mt-4 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)] text-[length:var(--text-step-0)]">
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-[var(--color-ink-muted)]">Mode</dt>
            <dd className="font-medium">{live ? 'Live Shopify store' : 'Synthetic fixtures'}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-[var(--color-ink-muted)]">Products resolved</dt>
            <dd className="tabular font-medium">{items.length}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-[var(--color-ink-muted)]">Uncategorised</dt>
            <dd className="tabular font-medium">{uncategorised.length}</dd>
          </div>
        </dl>
        {!live && (
          <p className="mt-4 max-w-[65ch] text-[length:var(--text-step--1)] leading-relaxed text-[var(--color-ink-muted)]">
            Every product below is invented placeholder data. Two names and prices were taken from
            the brand&rsquo;s public Tokopedia listing so the shapes are realistic; descriptions,
            sizes and images are not real. Set the Shopify env vars and this switches over with no
            code change.
          </p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-[length:var(--text-step-1)] font-semibold tracking-tight">
          Resolved catalogue
        </h2>
        <ul className="mt-4 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
          {items.map((product) => (
            <li key={product.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-4">
              <span className="min-w-0 flex-1 font-medium">{product.title}</span>
              <span className="tabular text-[length:var(--text-step--1)] text-[var(--color-ink-muted)]">
                {formatMoneyRange(product.priceRange.min, product.priceRange.max)}
              </span>
              <span className="w-full text-[length:var(--text-step--1)] text-[var(--color-ink-muted)]">
                {[
                  product.attributes.category,
                  product.attributes.gender,
                  product.attributes.inseamInches ? `${product.attributes.inseamInches}"` : null,
                  product.attributes.use,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'no facets derived'}
                {!product.availableForSale && ' · sold out'}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
