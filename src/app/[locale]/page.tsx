import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ProductGrid } from '@/components/commerce/ProductGrid';
import { Hero } from '@/components/hero/Hero';
import { Marquee } from '@/components/marketing/Marquee';
import { Showcase } from '@/components/showcase/Showcase';
import { SHOWCASE_HANDLES } from '@/components/showcase/handles';
import { hasLiveStore } from '@/lib/env';
import { isLocale, localePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getProduct, listProducts } from '@/lib/shopify';

/**
 * Homepage.
 *
 * A long scroll that tells the brand's story, with the full catalogue reachable
 * from the top of the page and again from the middle of it. Everything below
 * the hero is static HTML — only the cloth canvas is interactive — so the page
 * is fast and indexable despite the presentation.
 *
 * Section order and the devices used are documented in DESIGN.md.
 */

const SPECS = [
  {
    value: 'Parasut',
    id: 'Recycled polyester, ringan dan cepat kering',
    en: 'Recycled polyester, light and quick drying',
  },
  { value: '3" / 5"', id: 'Dua pilihan inseam', en: 'Two inseam options' },
  { value: 'XS–XL', id: 'Dipotong unisex', en: 'Cut unisex' },
  {
    value: '±1–3 cm',
    id: 'Toleransi produksi, dinyatakan terbuka',
    en: 'Production tolerance, stated openly',
  },
];

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const { items } = await listProducts({ first: 24 });
  // One garment per collection, loaded in full: the showcase shows fabric and
  // composition, which the list query deliberately does not carry.
  const showcase = (await Promise.all(SHOWCASE_HANDLES.map((handle) => getProduct(handle)))).filter(
    (product) => product !== null,
  );
  const id = locale === 'id';

  return (
    <>
      <Hero locale={locale} dict={dict} />

      <Showcase products={showcase} locale={locale} />

      {/* Statement. Vonder's device: one long sentence at reading size, with the
          load-bearing phrases given weight and one of them made a link. */}
      <section className="mx-auto max-w-[82rem] px-4 py-20 sm:px-6 sm:py-28">
        <p className="max-w-[24ch] text-[length:var(--text-title)] leading-[1.18] font-medium tracking-[-0.025em] text-balance">
          {id ? (
            <>
              Pelari nggak beli <span className="text-[var(--color-ink-faint)]">baju olahraga</span>
              . Mereka beli potongan tertentu, di{' '}
              <Link
                href={localePath(locale, '/shop')}
                className="underline decoration-[var(--color-signal-deep)] decoration-4 underline-offset-[6px]"
              >
                panjang tertentu
              </Link>
              , untuk usaha tertentu.
            </>
          ) : (
            <>
              Runners do not buy <span className="text-[var(--color-ink-faint)]">sportswear</span>.
              They buy a particular cut, at a{' '}
              <Link
                href={localePath(locale, '/shop')}
                className="underline decoration-[var(--color-signal-deep)] decoration-4 underline-offset-[6px]"
              >
                particular length
              </Link>
              , for a particular effort.
            </>
          )}
        </p>
      </section>

      <Marquee text={id ? 'LIHAT SEMUA PRODUK' : 'SHOP ALL'} />

      {/* The full catalogue, reachable without leaving the homepage. */}
      <section id="index" className="mx-auto max-w-[82rem] scroll-mt-24 px-4 py-20 sm:px-6">
        <div className="flex items-baseline justify-between gap-4 pb-3">
          <h2 className="meta">{dict.home.indexHeading}</h2>
          <Link href={localePath(locale, '/shop')} className="meta hover:text-[var(--color-ink)]">
            {dict.nav.all} →
          </Link>
        </div>

        <ProductGrid products={items} locale={locale} dict={dict} />

        {!hasLiveStore() && (
          <p className="meta mt-6 max-w-[62ch] tracking-normal normal-case">
            {id
              ? 'Nama, harga, dan ukuran di atas diambil dari toko marketplace Nimble. Fotonya masih placeholder.'
              : 'Names, prices and sizes above are read from Nimble’s marketplace shops. The photographs are still placeholders.'}
          </p>
        )}
      </section>

      {/* Spec band. Vonder puts its product details in a four-up grid; here the
          numbers are real ones pulled from the brand's own listings. */}
      <section className="border-y border-[var(--color-rule)] bg-[var(--color-paper-sunk)]">
        <div className="mx-auto max-w-[82rem] px-4 py-16 sm:px-6">
          <h2 className="meta mb-10">{id ? 'Bahan & Potongan' : 'Fabric & Cut'}</h2>
          <dl className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {SPECS.map((spec) => (
              <div key={spec.value} className="border-t border-[var(--color-rule-strong)] pt-4">
                <dt className="measure text-[length:var(--text-lead)] font-medium tracking-[-0.02em]">
                  {spec.value}
                </dt>
                <dd className="mt-2 max-w-[28ch] text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-soft)]">
                  {id ? spec.id : spec.en}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Care, as numbered steps. The brand's own words, from its listings. */}
      <section className="mx-auto max-w-[82rem] px-4 py-20 sm:px-6">
        <h2 className="text-[length:var(--text-title)] font-bold tracking-[var(--tracking-display)]">
          {id ? 'Rawat yang benar, pakai lebih lama.' : 'Care for it properly, wear it longer.'}
        </h2>
        <ol className="mt-10 border-t border-[var(--color-rule)]">
          {(id
            ? [
                'Jangan masukkan ke mesin cuci, jangan disikat kasar.',
                'Cuci tangan saja, jangan dicampur pakaian warna lain.',
                'Jangan disetrika.',
              ]
            : [
                'Keep it out of the machine, and do not scrub it hard.',
                'Hand wash only, never mixed with other colours.',
                'Do not iron it.',
              ]
          ).map((step, index) => (
            <li
              key={step}
              className="grid grid-cols-[3rem_1fr] items-baseline gap-4 border-b border-[var(--color-rule)] py-5"
            >
              <span className="meta num">{String(index + 1).padStart(2, '0')}</span>
              <span className="max-w-[52ch] text-[length:var(--text-lead)]">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Proof. Aggregate figures published on the brand's own marketplace
          shops — real numbers, no invented testimonials. */}
      <section className="border-t border-[var(--color-rule)]">
        <div className="mx-auto grid max-w-[82rem] gap-10 px-4 py-16 sm:grid-cols-3 sm:px-6">
          {[
            { figure: '5.0', label: id ? 'dari 209 penilaian' : 'from 209 ratings' },
            { figure: '2.300+', label: id ? 'pengikut toko' : 'shop followers' },
            { figure: '32', label: id ? 'bulan berjualan' : 'months trading' },
          ].map((stat) => (
            <div key={stat.figure}>
              <p className="measure num text-[length:var(--text-display)] leading-none font-bold tracking-[var(--tracking-display)]">
                {stat.figure}
              </p>
              <p className="meta mt-3">{stat.label}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto max-w-[82rem] px-4 pb-10 sm:px-6">
          <span className="meta tracking-normal normal-case">
            {id
              ? 'Angka dari toko Shopee dan Tokopedia Nimble, 28 November 2026.'
              : 'Figures from Nimble’s Shopee and Tokopedia shops, 28 November 2026.'}
          </span>
        </p>
      </section>

      <Marquee text={id ? 'MULAI BELANJA' : 'START SHOPPING'} className="border-b-0" />

      <section className="mx-auto max-w-[82rem] px-4 py-20 sm:px-6">
        <Link
          href={localePath(locale, '/shop')}
          className="inline-block bg-[var(--color-ink)] px-8 py-4 font-medium text-[var(--color-paper)]"
        >
          {dict.nav.all}
        </Link>
      </section>
    </>
  );
}
