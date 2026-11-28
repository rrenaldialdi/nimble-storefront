import Image from 'next/image';
import Link from 'next/link';

import { localePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { describeInseam } from '@/lib/inseam';
import { formatMoneyRange } from '@/lib/money';
import type { ProductSummary } from '@/lib/shopify/types';

/**
 * Product grid.
 *
 * The homepage's job is to sell, so every photograph is visible without
 * interaction. The previous version put the image behind a hover, which
 * failed twice: the reveal panel covered the inseam, use and price columns,
 * and on a touch device there is no hover at all, so the photographs never
 * appeared for most of this site's traffic.
 *
 * The split chart still earns its place on /shop, where the job is scanning
 * many products by number. Here the Pace Band discipline lives in the
 * typography and the data instead: numbered tiles, hairline rules, tabular
 * figures, one signal marker.
 */

function colourLabel(value: string | null): string | null {
  if (!value) return null;
  return value
    .split(/[\s-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function ProductGrid({
  products,
  locale,
  dict,
  priorityCount = 4,
}: {
  products: ProductSummary[];
  locale: Locale;
  dict: Dictionary;
  /** Above-the-fold tiles load eagerly; the rest stay lazy. */
  priorityCount?: number;
}) {
  if (products.length === 0) {
    return (
      <p className="border-y border-[var(--color-rule)] py-10 text-[var(--color-ink-soft)]">
        {dict.filters.noResults}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
      {products.map((product, index) => {
        const colour = colourLabel(product.attributes.colorFamily);
        const inseam = describeInseam(product.attributes.inseamInches, locale, { detail: false });
        const use = product.attributes.use
          ? (dict.use[product.attributes.use as keyof typeof dict.use] ?? product.attributes.use)
          : null;

        return (
          <li key={product.id} className="group">
            <Link
              href={localePath(locale, `/products/${product.handle}`)}
              className="block focus-visible:outline-offset-4"
            >
              <div className="relative aspect-4/5 w-full overflow-hidden bg-[var(--color-paper-sunk)]">
                {product.featuredImage ? (
                  <Image
                    src={product.featuredImage.url}
                    alt={product.featuredImage.altText}
                    fill
                    sizes="(min-width: 1024px) 23vw, 46vw"
                    priority={index < priorityCount}
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <span className="meta absolute inset-0 grid place-items-center">
                    {dict.product.noImage}
                  </span>
                )}

                {!product.availableForSale && (
                  <span className="absolute top-0 left-0 bg-[var(--color-ink)] px-2.5 py-1 text-[length:var(--text-meta)] font-medium text-[var(--color-paper)]">
                    {dict.product.soldOut}
                  </span>
                )}
              </div>

              {/* The signal marker: a rule that fills in on hover and focus. */}
              <div className="relative mt-3 h-px w-full bg-[var(--color-rule)]">
                <span className="absolute inset-y-0 left-0 w-0 bg-[var(--color-signal)] transition-[width] duration-300 ease-out group-focus-within:w-full group-hover:w-full" />
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-3">
                <span className="meta num">{String(index + 1).padStart(2, '0')}</span>
                <span className="measure num text-[length:var(--text-meta)]">
                  {formatMoneyRange(product.priceRange.min, product.priceRange.max)}
                </span>
              </div>

              <h3 className="mt-1 text-[length:var(--text-row)] leading-snug font-medium tracking-[-0.01em]">
                {product.title}
              </h3>

              <p className="meta mt-1">
                {[colour, inseam, use].filter(Boolean).join(' · ')}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
