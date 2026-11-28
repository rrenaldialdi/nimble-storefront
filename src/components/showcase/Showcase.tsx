'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useId, useState } from 'react';

import { formatMoney } from '@/lib/money';
import { localePath, type Locale } from '@/lib/i18n/config';
import type { Product } from '@/lib/shopify';

/**
 * Garment showcase.
 *
 * The device is a configurator: one garment held in the middle of the frame,
 * the technical reading of it down the left, the choices down the right. It
 * earns its space because a running short IS a spec — inseam, fabric, weight —
 * and a grid of thumbnails cannot show that the 3" and the half tight are
 * different objects.
 *
 * Everything outside the canvas is ordinary HTML: the specs, the prices and the
 * links are in the markup whether or not WebGL ever starts, so the section is
 * indexable and usable on a device that refuses the 3D entirely.
 */

const GarmentCanvas = dynamic(() => import('./GarmentCanvas').then((m) => m.GarmentCanvas), {
  ssr: false,
});

/** The words behind the model. Categories the brand actually sells. */
const WALL = ['Race Shorts', 'Half Tight', 'Longsleeve', 'Biker Short', 'Singlet', 'Socks'];

function specsFor(product: Product, locale: Locale) {
  const id = locale === 'id';
  const inseam = product.attributes.inseamInches;
  // Only what the brand's own listings actually say. A garment whose fabric is
  // not published shows fewer rows rather than a plausible-looking guess.
  return [
    { label: id ? 'Seri' : 'Series', value: product.attributes.series },
    { label: id ? 'Jenis' : 'Category', value: product.attributes.category },
    { label: id ? 'Bahan' : 'Fabric', value: product.fabric },
    { label: id ? 'Komposisi' : 'Composition', value: product.composition },
    { label: 'Inseam', value: inseam ? `${inseam}"` : null },
    {
      label: id ? 'Potongan' : 'Cut',
      value: product.attributes.gender === 'womens' ? (id ? 'Wanita' : 'Women') : 'Unisex',
    },
    { label: id ? 'Untuk' : 'For', value: product.attributes.use },
    {
      label: id ? 'Toleransi' : 'Tolerance',
      value: product.sizeChart?.tolerance ?? null,
    },
  ].filter((spec): spec is { label: string; value: string } => Boolean(spec.value));
}

export function Showcase({ products, locale }: { products: Product[]; locale: Locale }) {
  const [index, setIndex] = useState(0);
  const [technical, setTechnical] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const headingId = useId();

  const onUnsupported = useCallback(() => setUnsupported(true), []);

  const id = locale === 'id';
  const product = products[index];
  if (!product) return null;

  const specs = specsFor(product, locale);
  const sizes = product.options.find((o) => /ukuran|size/i.test(o.name))?.values ?? [];

  return (
    <section
      aria-labelledby={headingId}
      className="relative isolate overflow-hidden bg-[var(--color-dark-ground)] text-[var(--color-on-dark)]"
    >
      {/* The word wall. Set large, kept barely above the ground, and hidden
          from assistive tech — it is wallpaper, and reading it aloud would be
          six category names interrupting the actual content.

          Held to the top band on narrow screens, where the rails stack UNDER
          the model: a wall running the full height would sit behind the
          measurements and make them harder to read. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 flex h-[58%] flex-col justify-center gap-[1vh] overflow-hidden select-none lg:h-full"
      >
        {WALL.map((word, i) => (
          <span
            key={word}
            className="block text-center text-[12vw] leading-[0.95] font-bold tracking-[-0.05em] whitespace-nowrap text-[var(--color-on-dark)] sm:text-[8vw]"
            style={{ opacity: 0.028 + Math.abs(2.5 - i) * 0.006 }}
          >
            {word}
          </span>
        ))}
      </div>

      <div className="mx-auto max-w-[82rem] px-4 pt-14 pb-10 sm:px-6 sm:pt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--color-on-dark)]/15 pb-3">
          <h2 id={headingId} className="meta text-[var(--color-on-dark)]/70">
            {id ? 'Ruang Pas' : 'Fitting Room'}
          </h2>

          <button
            type="button"
            onClick={() => setTechnical((t) => !t)}
            aria-pressed={technical}
            className="meta border-b border-[var(--color-on-dark)]/30 pb-1 text-[var(--color-on-dark)]/70 transition-colors hover:border-[var(--color-signal)] hover:text-[var(--color-on-dark)]"
          >
            {id ? 'Tampilan teknis' : 'Technical view'} [{technical ? '✓' : ' '}]
          </button>
        </div>

        <div className="grid gap-x-8 gap-y-6 pt-8 lg:grid-cols-[14rem_1fr_15rem]">
          {/* Left rail: what the garment is made of. */}
          <dl className="order-2 self-start lg:order-1">
            {specs.map((spec) => (
              <div
                key={spec.label}
                className="grid grid-cols-[1fr_auto] items-baseline gap-3 border-t border-[var(--color-on-dark)]/12 py-2.5"
              >
                <dt className="meta text-[var(--color-on-dark)]/50">{spec.label}</dt>
                <dd className="measure text-right text-[length:var(--text-meta)] text-[var(--color-on-dark)]/90">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* The model. */}
          <div className="relative order-1 lg:order-2">
            <div className="relative mx-auto aspect-4/5 w-full max-w-[34rem] sm:aspect-square">
              {!unsupported && (
                <GarmentCanvas
                  garment={index}
                  technical={technical}
                  onUnsupported={onUnsupported}
                  className="absolute inset-0 h-full w-full"
                />
              )}

              {/* Contact shadow. Without something under it the garment floats
                  in a way that reads as a mistake rather than as a choice. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[18%] bottom-[6%] -z-10 h-10 rounded-[50%] bg-[#05070d] blur-xl"
              />

              {unsupported && (
                <div className="absolute inset-0 grid place-items-center">
                  <p className="meta max-w-[24ch] text-center tracking-normal text-[var(--color-on-dark)]/60 normal-case">
                    {id
                      ? 'Model 3D butuh WebGL. Spesifikasi lengkapnya ada di samping.'
                      : 'The 3D model needs WebGL. The full specification is alongside.'}
                  </p>
                </div>
              )}
            </div>

            <p className="meta mt-3 text-center tracking-normal text-[var(--color-on-dark)]/65 normal-case">
              {id
                ? 'Model 3D, bukan foto produk. Geser untuk memutar.'
                : 'A 3D model, not a photograph. Drag to turn it.'}
            </p>
          </div>

          {/* Right rail: the choices. */}
          <div className="order-3 self-start">
            <p className="measure text-[length:var(--text-lead)] leading-tight font-medium tracking-[-0.02em]">
              {product.title}
            </p>
            <p className="measure num mt-1 text-[var(--color-on-dark)]/70">
              {formatMoney(product.priceRange.min)}
            </p>

            {sizes.length > 0 && (
              <>
                <p className="meta mt-6 text-[var(--color-on-dark)]/50">
                  {id ? 'Ukuran' : 'Size'}
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {sizes.map((size) => (
                    <li
                      key={size}
                      className="measure border border-[var(--color-on-dark)]/25 px-2.5 py-1 text-[length:var(--text-meta)] text-[var(--color-on-dark)]/80"
                    >
                      {size}
                    </li>
                  ))}
                </ul>
              </>
            )}

            <Link
              href={localePath(locale, `/products/${product.handle}`)}
              className="mt-7 inline-block bg-[var(--color-signal)] px-6 py-3 font-medium text-[var(--color-on-signal)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              {id ? 'Lihat produk' : 'View product'}
            </Link>
          </div>
        </div>

        {/* Garment tabs. Real buttons in a real list: reachable by keyboard,
            and the current one is announced rather than only coloured. */}
        <ul className="mt-10 grid grid-cols-3 border-t border-[var(--color-on-dark)]/15">
          {products.map((item, i) => (
            <li key={item.handle}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index ? 'true' : undefined}
                className={`group relative w-full px-2 py-4 text-left transition-colors ${
                  i === index ? 'text-[var(--color-on-dark)]' : 'text-[var(--color-on-dark)]/65'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-px transition-colors ${
                    i === index ? 'bg-[var(--color-signal)]' : 'bg-transparent'
                  }`}
                />
                <span className="meta num block text-[var(--color-on-dark)]/65">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="mt-1 block text-[length:var(--text-meta)] leading-snug sm:text-[length:var(--text-body)]">
                  {item.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
