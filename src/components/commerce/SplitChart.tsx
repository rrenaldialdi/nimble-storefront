import Image from 'next/image';
import Link from 'next/link';

import { localePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { describeInseam, inseamLabel } from '@/lib/inseam';
import { formatMoneyRange } from '@/lib/money';
import type { ProductSummary } from '@/lib/shopify/types';
import { categoryLabel, type CategorySlug } from '@/lib/taxonomy';

/**
 * The split chart.
 *
 * This is the signature of the direction and the homepage's primary
 * navigation: one numbered row per garment, hairline-ruled, carrying name,
 * inseam, use and price in tabular figures. Hovering a row brings its
 * photograph in beside it.
 *
 * No JavaScript, so the whole thing is a server component and the first
 * viewport is HTML.
 *
 * Why this and not a card grid: a card grid asks a runner to compare
 * photographs. This asks them to compare numbers, which is how someone who
 * already knows they want a 3-inch split short actually shops. That makes it
 * right for /shop and wrong for the homepage, which has to sell — see
 * ProductGrid.
 *
 * An earlier version revealed the photograph on hover in a floating panel.
 * It covered the inseam, use and price columns, and on a touch device the
 * photograph never appeared at all. The thumbnail is now a column of its own,
 * always present, covering nothing.
 */

function inseamCell(value: number | null, locale: Locale): string {
  // Inches and centimetres, no landmark: the chart is a dense row of columns
  // and "mid-thigh" would wrap into the one beside it.
  return describeInseam(value, locale, { detail: false }) ?? '—';
}

/** 'black grey' -> 'Black Grey'. Colour facets are stored as lowercase slugs. */
function colourLabel(value: string | null): string | null {
  if (!value) return null;
  return value
    .split(/[\s-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function SplitChart({
  products,
  locale,
  dict,
}: {
  products: ProductSummary[];
  locale: Locale;
  dict: Dictionary;
}) {
  if (products.length === 0) {
    return (
      <p className="border-y border-[var(--color-rule)] py-10 text-[var(--color-ink-soft)]">
        {dict.filters.noResults}
      </p>
    );
  }

  return (
    <div className="border-t border-[var(--color-rule)]">
      {/* Column headers. Present for sighted scanning; the list below carries
          its own labels for screen readers, so this is decorative. */}
      <div
        aria-hidden="true"
        className="hidden grid-cols-[2.5rem_3.5rem_1fr_4rem_6rem_8rem] items-center gap-4 border-b border-[var(--color-rule)] px-2 py-2 sm:grid"
      >
        <span className="meta">No</span>
        <span />
        <span className="meta">Produk / Warna</span>
        <span className="meta text-end">{inseamLabel(locale)}</span>
        <span className="meta">{dict.product.use}</span>
        <span className="meta text-end">Harga</span>
      </div>

      <ul>
        {products.map((product, index) => {
          const { attributes } = product;
          const colour = colourLabel(attributes.colorFamily);
          const useLabel = attributes.use
            ? (dict.use[attributes.use as keyof typeof dict.use] ?? attributes.use)
            : '—';

          return (
            <li
              key={product.id}
              className="row-hoverable group relative border-b border-[var(--color-rule)]"
            >
              <span className="row-marker" aria-hidden="true" />

              <Link
                href={localePath(locale, `/products/${product.handle}`)}
                className="grid grid-cols-[2rem_3rem_1fr_auto] items-center gap-3 px-2 py-3 sm:grid-cols-[2.5rem_3.5rem_1fr_4rem_6rem_8rem] sm:gap-4"
              >
                <span className="meta num">{String(index + 1).padStart(2, '0')}</span>

                <span className="relative block aspect-4/5 w-full overflow-hidden bg-[var(--color-paper-sunk)]">
                  {product.featuredImage ? (
                    <Image
                      src={product.featuredImage.url}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : null}
                </span>

                <span className="min-w-0">
                  <span className="block truncate text-[length:var(--text-row)] font-medium tracking-[-0.01em]">
                    {product.title}
                  </span>

                  {/* The colourway is what separates two rows whose titles are
                      identical — this brand ships the same cut in Black and
                      Grey, so without it the chart reads as a duplicate. */}
                  <span className="meta mt-0.5 hidden sm:block">{colour ?? '—'}</span>

                  <span className="meta mt-0.5 block sm:hidden">
                    {[
                      colour,
                      attributes.category
                        ? categoryLabel(attributes.category as CategorySlug, locale)
                        : null,
                      inseamCell(attributes.inseamInches, locale),
                      useLabel,
                    ]
                      .filter((part) => part && part !== '—')
                      .join(' · ')}
                  </span>
                  {!product.availableForSale && (
                    <span className="meta mt-0.5 block text-[var(--color-critical)]">
                      {dict.product.soldOut}
                    </span>
                  )}
                </span>

                <span className="measure num hidden text-end text-[length:var(--text-meta)] sm:block">
                  {inseamCell(attributes.inseamInches, locale)}
                </span>

                <span className="meta hidden sm:block">{useLabel}</span>

                <span className="measure num text-end text-[length:var(--text-meta)]">
                  {formatMoneyRange(product.priceRange.min, product.priceRange.max)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
