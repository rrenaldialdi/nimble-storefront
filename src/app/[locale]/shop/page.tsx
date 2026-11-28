import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SplitChart } from '@/components/commerce/SplitChart';
import { isLocale, LOCALES, LOCALE_TAGS, localePath } from '@/lib/i18n/config';
import { getDictionary, interpolate } from '@/lib/i18n/dictionaries';
import { listProducts } from '@/lib/shopify';
import {
  GROUPS,
  isBackInStock,
  isNew,
  isOnSale,
  matchesFilter,
  type CollectionFilter,
  type Group,
} from '@/lib/collections';
import { EDITS, editLabel, genderLabel, groupLabel, type Edit } from '@/lib/navigation';
import {
  CATEGORIES,
  GENDERS,
  categoryLabel,
  resolveCategorySlug,
  type CategorySlug,
  type Gender,
} from '@/lib/taxonomy';

/**
 * Shop index.
 *
 * Filtering happens in the URL rather than in client state, so a filtered view
 * is linkable, shareable and indexable. `?cat=shorts` is a real page, and so is
 * `?gender=womens&group=bottom`.
 *
 * Every parameter is validated against the taxonomy before it is used. An
 * unknown value filters to nothing rather than reaching the API, because a
 * query string is user input and `?cat=<script>` must be as boring as
 * `?cat=hoodie`.
 */

/** Validates one query parameter against a known set. Unknown becomes undefined. */
function oneOf<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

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
  searchParams: Promise<{ cat?: string; gender?: string; group?: string; collection?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { cat, gender: genderParam, group: groupParam, collection } = await searchParams;
  const dict = getDictionary(locale);

  const activeCategory = cat ? resolveCategorySlug(cat) : null;
  const activeGender = oneOf<Gender>(genderParam, GENDERS);
  const activeGroup = oneOf<Group>(groupParam, GROUPS);
  const activeEdit = oneOf<Edit>(collection, EDITS);

  // A parameter that was supplied but did not resolve is a dead filter, not a
  // reason to show the whole catalogue: silently ignoring it would show someone
  // following a stale link a page that looks right and is not.
  const invalidFilter =
    (Boolean(cat) && activeCategory === null) ||
    (Boolean(genderParam) && !activeGender) ||
    (Boolean(groupParam) && !activeGroup) ||
    (Boolean(collection) && !activeEdit);

  const { items } = await listProducts({ first: 60 });

  const filter: CollectionFilter = {
    category: activeCategory,
    gender: activeGender ?? null,
    group: activeGroup ?? null,
  };

  const matchesEdit = (product: (typeof items)[number]) => {
    if (!activeEdit) return true;
    if (activeEdit === 'new') return isNew(product);
    if (activeEdit === 'sale') return isOnSale(product);
    return isBackInStock(product);
  };

  const products = invalidFilter
    ? []
    : items.filter((product) => matchesFilter(product, filter) && matchesEdit(product));

  // The heading names what is actually on screen. Leaving it at "All Products"
  // while a filter is applied tells someone arriving on a shared link that they
  // are looking at the whole catalogue when they are not.
  const headingParts = [
    activeGender ? genderLabel(activeGender, locale) : null,
    activeEdit ? editLabel(activeEdit, locale) : null,
    activeCategory
      ? categoryLabel(activeCategory, locale)
      : activeGroup
        ? groupLabel(activeGroup, locale)
        : null,
  ].filter(Boolean);
  const heading = headingParts.length ? headingParts.join(' · ') : dict.nav.all;

  const categorySlugs = Object.keys(CATEGORIES) as CategorySlug[];
  // Only offer a category chip that would return something under the filters
  // already applied. A chip that leads to an empty page is a bug the customer
  // has to discover by clicking.
  const narrowed = items.filter((product) =>
    matchesFilter(product, { gender: filter.gender, group: filter.group }),
  );
  const availableSlugs = categorySlugs.filter((slug) =>
    narrowed.some((product) => product.attributes.category === slug),
  );

  const keep = [
    activeGender ? `gender=${activeGender}` : null,
    activeGroup && !activeCategory ? `group=${activeGroup}` : null,
  ].filter(Boolean);
  const chipHref = (slug: CategorySlug) =>
    `${localePath(locale, '/shop')}?${[...keep, `cat=${slug}`].join('&')}`;
  const clearHref = keep.length
    ? `${localePath(locale, '/shop')}?${keep.join('&')}`
    : localePath(locale, '/shop');

  return (
    <div className="mx-auto max-w-[82rem] px-4 sm:px-6">
      <header className="py-10 sm:py-12">
        <h1 className="text-[length:var(--text-title)] font-bold tracking-[var(--tracking-display)]">
          {heading}
        </h1>
      </header>

      {availableSlugs.length > 0 && (
        <nav aria-label={dict.filters.category} className="flex flex-wrap gap-2 pb-6">
          <a
            href={clearHref}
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
              href={chipHref(slug)}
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
        {interpolate(dict.filters.results, {
          count: products.length,
          // Indonesian does not inflect for number, so the plural marker is a
          // token the Indonesian string simply never uses.
          s: products.length === 1 ? '' : 's',
        })}
      </p>

      <div className="pb-20">
        <SplitChart products={products} locale={locale} dict={dict} />
      </div>
    </div>
  );
}
