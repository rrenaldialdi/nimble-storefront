import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ProductGrid } from '@/components/commerce/ProductGrid';
import { BannerBoard } from '@/components/content/BannerBoard';
import { EditorialStrip } from '@/components/content/EditorialStrip';
import { Stage } from '@/components/stage/Stage';
import { SHOWCASE_HANDLES } from '@/components/stage/handles';
import { getBanners, getEditorials } from '@/lib/content';
import { hasLiveStore } from '@/lib/env';
import { isLocale, localePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getProduct, listProducts } from '@/lib/shopify';

/**
 * Homepage.
 *
 * One stage, then the catalogue, then the things a buyer asks before paying:
 * what it is made of, how to keep it, and whether anyone else has bought one.
 *
 * The page is set on a studio ground and holds to it: no section inverts, no
 * section introduces a second accent, and the only saturated colour on the
 * page is the garment's own. An earlier pass had a dark hero, a dark
 * configurator and a light catalogue, which is what made it read as three
 * pages stapled together rather than one.
 *
 * Everything below the stage is static markup, so the page is fast and
 * indexable despite the 3D at the top.
 */

const SPECS = [
  {
    value: 'Parasut',
    id: 'Recycled polyester, ringan dan cepat kering',
    en: 'Recycled polyester, light and quick drying',
  },
  {
    value: '3" / 5"',
    id: 'Dua panjang kaki: setengah paha atau atas lutut',
    en: 'Two inseams: mid-thigh or above the knee',
  },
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
  // Campaign content, authored by the client in Shopify admin. Both are
  // scheduled, so an ended promo disappears without anyone remembering to
  // take it down.
  const [banners, editorials] = await Promise.all([
    getBanners(locale),
    getEditorials(locale, { first: 3 }),
  ]);
  // One garment per collection, loaded in full: the stage annotates fabric and
  // composition, which the list query deliberately does not carry.
  const staged = (await Promise.all(SHOWCASE_HANDLES.map((handle) => getProduct(handle)))).filter(
    (product) => product !== null,
  );
  const id = locale === 'id';

  return (
    <>
      <Stage products={staged} locale={locale} />

      {/* Statement. One long sentence at reading size, with the load-bearing
          phrases given weight and one of them made a link. */}
      <section className="mx-auto max-w-[82rem] px-4 py-24 sm:px-6 sm:py-32">
        <p className="display max-w-[24ch] text-[length:var(--text-title)] leading-[1.18] font-medium text-balance">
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

      <BannerBoard banners={banners} locale={locale} />

      {/* The full catalogue, reachable without leaving the homepage.

          The scrolling marquee that used to sit here is gone. It was the one
          device on the page shouting, and on a studio ground a band of moving
          capitals is the visual equivalent of a klaxon between two quiet
          rooms. */}
      <section id="index" className="mx-auto max-w-[82rem] scroll-mt-24 px-4 py-20 sm:px-6">
        <div className="flex items-baseline justify-between gap-4 border-t border-[var(--color-ink)] pt-3 pb-3">
          <h2 className="display text-[length:var(--text-lead)] font-medium">{dict.home.indexHeading}</h2>
          <Link href={localePath(locale, '/shop')} className="meta hover:text-[var(--color-ink)]">
            {dict.nav.all} →
          </Link>
        </div>

        <ProductGrid products={items} locale={locale} dict={dict} />

        {!hasLiveStore() && (
          <p className="meta mt-6 max-w-[62ch] tracking-normal normal-case">
            {id
              ? 'Nama, harga, dan ukuran di atas diambil dari toko marketplace Nimble. Lima produk pakai foto dari video produk Nimble; lima sisanya pakai render 3D dan ditandai sebagai render.'
              : 'Names, prices and sizes above are read from Nimble’s marketplace shops. Five products use stills from Nimble’s own product video; the other five use 3D renders, and say so.'}
          </p>
        )}
      </section>

      <EditorialStrip
        editorials={editorials}
        locale={locale}
        heading={dict.content.journalHeading}
      />

      {/* Spec band. Vonder puts its product details in a four-up grid; here the
          numbers are real ones pulled from the brand's own listings. */}
      <section className="border-y border-[var(--color-rule)] bg-[var(--color-paper-sunk)]">
        <div className="mx-auto max-w-[82rem] px-4 py-16 sm:px-6">
          <h2 className="display mb-10 text-[length:var(--text-lead)] font-medium">{id ? 'Bahan & Potongan' : 'Fabric & Cut'}</h2>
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
        <h2 className="display text-[length:var(--text-title)] font-medium">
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
              <p className="display measure text-[length:var(--text-display)] leading-none font-medium">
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

      {/* Closing. One line and one way out, on the same ground as everything
          above it. */}
      <section className="border-t border-[var(--color-rule)]">
        <div className="mx-auto flex max-w-[82rem] flex-wrap items-center justify-between gap-6 px-4 py-20 sm:px-6">
          <p className="display max-w-[18ch] text-[length:var(--text-title)] leading-[1.1] font-medium">
            {id ? 'Pilih panjangmu.' : 'Pick your length.'}
          </p>
          <Link
            href={localePath(locale, '/shop')}
            className="bg-[var(--color-ink)] px-8 py-4 text-[length:var(--text-meta)] font-medium tracking-[0.04em] text-[var(--color-paper)] uppercase transition-transform duration-200 hover:-translate-y-0.5"
          >
            {dict.nav.all}
          </Link>
        </div>
      </section>
    </>
  );
}
