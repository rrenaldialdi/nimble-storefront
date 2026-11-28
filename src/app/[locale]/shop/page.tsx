import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SplitChart } from '@/components/commerce/SplitChart';
import { isLocale, LOCALES, LOCALE_TAGS, localePath } from '@/lib/i18n/config';
import { getDictionary, interpolate } from '@/lib/i18n/dictionaries';
import { listProducts } from '@/lib/shopify';
import { CATEGORIES, categoryLabel, resolveCategorySlug, type CategorySlug } from '@/lib/taxonomy';

/**
 * Shop index.
 *
 * Filtering happens in the URL rather than in client state, so a filtered view
 * is linkable, shareable and indexable. `?cat=shorts` is a real page.
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);

  return {
    title: dict.nav.shop,
    alternates: {
      canonical: localePath(locale, '/shop'),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_TAGS[l], localePath(l, '/shop')])),
    },
  };
}

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ cat?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { cat } = await searchParams;
  const dict = getDictionary(locale);

  // Never trust a query parameter. An unknown slug filters to nothing rather
  // than reaching the API.
  const activeCategory = cat ? resolveCategorySlug(cat) : null;
  const invalidFilter = Boolean(cat) && activeCategory === null;

  const { items } = await listProducts({ first: 60 });
  const products = activeCategory
    ? items.filter((product) => product.attributes.category === activeCategory)
    : invalidFilter
      ? []
      : items;

  const categorySlugs = Object.keys(CATEGORIES) as CategorySlug[];
  const availableSlugs = categorySlugs.filter((slug) =>
    items.some((product) => product.attributes.category === slug),
  );

  return (
    <div className="mx-auto max-w-[82rem] px-4 sm:px-6">
      <header className="py-10 sm:py-12">
        <h1 className="text-[length:var(--text-title)] font-bold tracking-[var(--tracking-display)]">
          {activeCategory ? categoryLabel(activeCategory, locale) : dict.nav.all}
        </h1>
      </header>

      {availableSlugs.length > 0 && (
        <nav aria-label={dict.filters.category} className="flex flex-wrap gap-2 pb-6">
          <a
            href={localePath(locale, '/shop')}
            aria-current={!activeCategory ? 'page' : undefined}
            className={
              !activeCategory
                ? 'meta bg-[var(--color-ink)] px-3 py-1.5 text-[var(--color-paper)]'
                : 'meta border border-[var(--color-rule-strong)] px-3 py-1.5 hover:border-[var(--color-ink)]'
            }
          >
            {dict.filters.clear}
          </a>
          {availableSlugs.map((slug) => (
            <a
              key={slug}
              href={`${localePath(locale, '/shop')}?cat=${slug}`}
              aria-current={activeCategory === slug ? 'page' : undefined}
              className={
                activeCategory === slug
                  ? 'meta bg-[var(--color-ink)] px-3 py-1.5 text-[var(--color-paper)]'
                  : 'meta border border-[var(--color-rule-strong)] px-3 py-1.5 hover:border-[var(--color-ink)]'
              }
            >
              {categoryLabel(slug, locale)}
            </a>
          ))}
        </nav>
      )}

      <p className="meta num pb-3">
        {interpolate(dict.filters.results, { count: products.length })}
      </p>

      <div className="pb-20">
        <SplitChart products={products} locale={locale} dict={dict} />
      </div>
    </div>
  );
}
