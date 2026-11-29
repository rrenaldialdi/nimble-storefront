import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';

import { ProductPurchase } from '@/components/commerce/ProductPurchase';
import { SizeGuide } from '@/components/commerce/SizeGuide';
import { isLocale, LOCALES, LOCALE_TAGS, localePath, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { describeInseam, inseamLabel } from '@/lib/inseam';
import { getProduct, listAllProductHandles } from '@/lib/shopify';
import { categoryLabel, type CategorySlug } from '@/lib/taxonomy';

/**
 * Product page.
 *
 * Statically generated per handle and per locale, revalidated by the stock
 * webhook. The spec table is the point: this brand sells on measurements, so
 * the measurements are presented as a table of data rather than buried in
 * marketing prose.
 */

export async function generateStaticParams() {
  const handles = await listAllProductHandles();
  return LOCALES.flatMap((locale) => handles.map(({ handle }) => ({ locale, handle })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}): Promise<Metadata> {
  const { locale, handle } = await params;
  if (!isLocale(locale)) return {};

  const product = await getProduct(handle);
  if (!product) return { title: 'Not found' };

  return {
    title: product.seo.title,
    description: product.seo.description,
    alternates: {
      canonical: localePath(locale, `/products/${handle}`),
      languages: Object.fromEntries(
        LOCALES.map((l) => [LOCALE_TAGS[l], localePath(l, `/products/${handle}`)]),
      ),
    },
    openGraph: {
      title: product.seo.title,
      description: product.seo.description,
      images: product.featuredImage ? [{ url: product.featuredImage.url }] : [],
    },
  };
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[var(--color-rule)] py-2.5">
      <dt className="meta">{label}</dt>
      <dd className="measure num text-[length:var(--text-meta)]">{value}</dd>
    </div>
  );
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}) {
  const { locale, handle } = await params;
  if (!isLocale(locale)) notFound();

  const product = await getProduct(handle);
  if (!product) notFound();

  const dict = getDictionary(locale);
  const { attributes } = product;
  const typedLocale: Locale = locale;

  const specs: { label: string; value: string }[] = [];
  if (attributes.category) {
    specs.push({
      label: dict.filters.category,
      value: categoryLabel(attributes.category as CategorySlug, typedLocale),
    });
  }
  if (attributes.inseamInches !== null) {
    specs.push({
      label: inseamLabel(typedLocale),
      value: describeInseam(attributes.inseamInches, typedLocale)!,
    });
  }
  if (attributes.use) {
    specs.push({
      label: dict.product.use,
      value: dict.use[attributes.use as keyof typeof dict.use] ?? attributes.use,
    });
  }
  if (attributes.gender) {
    specs.push({ label: dict.product.gender, value: dict.gender[attributes.gender] });
  }
  if (product.fabric) {
    specs.push({ label: locale === 'id' ? 'Bahan' : 'Fabric', value: product.fabric });
  }
  if (product.composition) {
    specs.push({
      label: locale === 'id' ? 'Komposisi' : 'Composition',
      value: product.composition,
    });
  }
  // The SKU is not a specification. Nobody chooses a short by its part number,
  // and sitting it among fabric and inseam at equal weight made a seven-row
  // table where five rows are what the customer is actually deciding on.
  // It stays on the page — it is what a support conversation needs — but
  // below the fold of the decision.
  const firstSku = product.variants.find((variant) => variant.sku)?.sku?.replace(
    /-[A-Z0-9]{1,4}$/,
    '',
  );

  return (
    <div className="mx-auto max-w-[82rem] px-4 sm:px-6">
      <div className="grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-14">
        <div className="flex flex-col gap-3">
          {product.images.length > 0 ? (
            product.images.map((image, index) => (
              <div
                key={image.url}
                className="relative aspect-4/5 w-full overflow-hidden bg-[var(--color-paper-sunk)]"
              >
                <Image
                  src={image.url}
                  alt={image.altText}
                  fill
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  priority={index === 0}
                  className="object-cover"
                />
              </div>
            ))
          ) : (
            <div className="flex aspect-4/5 w-full items-center justify-center border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-paper-sunk)]">
              <p className="meta">{dict.product.noImage}</p>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          {product.imagery === 'render' && (
            <p className="meta mb-3 text-[var(--color-ink-faint)]">
              {locale === 'id'
                ? 'Gambar di samping render 3D, bukan foto produk'
                : 'The images alongside are 3D renders, not photographs'}
            </p>
          )}
          <h1 className="display text-[length:var(--text-title)] leading-[1.1] font-medium">
            {product.title}
          </h1>

          <ProductPurchase product={product} dict={dict} />

          {product.sizeChart && (
            <SizeGuide
              chart={product.sizeChart}
              dict={dict}
              locale={typedLocale}
              inseamInches={attributes.inseamInches}
            />
          )}

          {specs.length > 0 && (
            <section className="mt-12">
              <h2 className="display mb-2 text-[length:var(--text-lead)] font-medium">
                {dict.product.specifications}
              </h2>
              <dl className="border-t border-[var(--color-rule)]">
                {specs.map((spec) => (
                  <SpecRow key={spec.label} label={spec.label} value={spec.value} />
                ))}
              </dl>
              {firstSku && (
                <p className="meta measure mt-3 text-[var(--color-ink-faint)]">
                  {dict.product.sku} {firstSku}
                </p>
              )}
            </section>
          )}

          {product.care.length > 0 && (
            <section className="mt-12">
              <h2 className="display mb-3 text-[length:var(--text-lead)] font-medium">
                {locale === 'id' ? 'Perawatan' : 'Care'}
              </h2>
              <ul className="max-w-[60ch] list-none space-y-1.5">
                {product.care.map((line, index) => (
                  <li
                    key={line}
                    className="grid grid-cols-[1.75rem_1fr] text-[length:var(--text-meta)] text-[var(--color-ink-soft)]"
                  >
                    <span className="measure num">{String(index + 1).padStart(2, '0')}</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {product.description && (
            <section className="mt-10">
              <h2 className="display mb-3 text-[length:var(--text-lead)] font-medium">
                {dict.product.description}
              </h2>
              <p className="max-w-[65ch] leading-relaxed text-[var(--color-ink-soft)]">
                {product.description}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
