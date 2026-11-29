'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useId, useState } from 'react';

import { describeInseam, inseamLabel } from '@/lib/inseam';
import { formatMoney } from '@/lib/money';
import { localePath, type Locale } from '@/lib/i18n/config';
import type { Product } from '@/lib/shopify';

/**
 * The stage.
 *
 * One subject, one frame. The page used to open with a shader hero and then,
 * a screen later, show a second canvas in a configurator — two pieces of 3D
 * saying different things in different visual languages, which is most of why
 * the homepage read as assembled rather than designed.
 *
 * This is the single opening: a garment lit on a seamless, the specifications
 * floating beside it where a tech pack would annotate them, and the switcher
 * along the bottom. Everything that was in the old hero — the name, the
 * promise, the route into the catalogue — is here, on the same ground.
 *
 * Only the canvas needs WebGL. The name, specs, price, sizes and links are
 * markup, so the section still says everything it needs to with the 3D absent.
 */

const GarmentCanvas = dynamic(() => import('./GarmentCanvas').then((m) => m.GarmentCanvas), {
  ssr: false,
});

interface Callout {
  label: string;
  value: string;
}

/**
 * The floating annotations.
 *
 * Only what the brand's own listings publish. A garment with no stated fabric
 * gets fewer annotations rather than a plausible-sounding invention — these
 * sit in the position a spec sheet occupies, and a made-up value there would
 * be read as a measurement.
 */
function calloutsFor(product: Product, locale: Locale): Callout[] {
  const id = locale === 'id';
  const inseam = product.attributes.inseamInches;

  return [
    product.fabric ? { label: id ? 'Bahan' : 'Fabric', value: product.fabric } : null,
    product.composition
      ? { label: id ? 'Komposisi' : 'Composition', value: product.composition }
      : null,
    inseam ? { label: inseamLabel(locale), value: describeInseam(inseam, locale)! } : null,
    product.attributes.use
      ? { label: id ? 'Untuk' : 'Built for', value: product.attributes.use }
      : null,
    product.sizeChart?.tolerance
      ? { label: id ? 'Toleransi' : 'Tolerance', value: product.sizeChart.tolerance }
      : null,
  ].filter((c): c is Callout => c !== null);
}

/**
 * Where each annotation sits.
 *
 * Two columns, flush to the same gutter as the product name below and to the
 * wordmark above — not scattered at percentages. They were previously at
 * left-4%, left-6%, right-5% and right-7%, which is four different edges and
 * reads as drift rather than as placement. Vertical positions alternate down
 * the two columns so the eye moves in a zigzag past the garment instead of
 * down one side of it.
 */
const SLOTS = [
  'left-0 top-[26%] text-left',
  'right-0 top-[38%] text-right',
  'left-0 top-[54%] text-left',
  'right-0 top-[66%] text-right',
  'left-0 top-[80%] text-left',
];

export function Stage({ products, locale }: { products: Product[]; locale: Locale }) {
  const [index, setIndex] = useState(0);
  const [technical, setTechnical] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const headingId = useId();
  const onUnsupported = useCallback(() => setUnsupported(true), []);

  const id = locale === 'id';
  const product = products[index];
  if (!product) return null;

  const callouts = calloutsFor(product, locale);
  const sizes = product.options.find((o) => /ukuran|size/i.test(o.name))?.values ?? [];

  return (
    <section
      aria-labelledby={headingId}
      className="relative isolate flex min-h-[94svh] flex-col overflow-hidden"
      style={{
        background:
          'radial-gradient(120% 90% at 50% 8%, var(--color-stage-top) 0%, var(--color-stage-bottom) 62%, var(--color-stage-edge) 100%)',
      }}
    >
      <h1 id={headingId} className="sr-only">
        NIMBLE — {product.title}
      </h1>

      {/* The wordmark. Set light and large, held to one side, so it reads as
          the name of the place rather than as a headline competing with the
          garment for the centre of the frame. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[10%] z-10 hidden lg:block"
      >
        <div className="mx-auto max-w-[82rem] px-4 sm:px-6">
          <span className="display block text-right text-[clamp(3rem,6.5vw,6rem)] leading-[0.85] font-normal text-[var(--color-ink)]/90">
            NIMBLE
          </span>
        </div>
      </div>

      <div className="relative flex-1">
        <div className="absolute inset-0">
          {!unsupported && (
            <GarmentCanvas
              garment={index}
              technical={technical}
              colourway={product.attributes.colorFamily}
              onUnsupported={onUnsupported}
              className="h-full w-full"
            />
          )}
        </div>

        {/* Contact shadow, under the model and behind the annotations. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[14%] left-1/2 h-14 w-[42%] max-w-[26rem] -translate-x-1/2 rounded-[50%] bg-[var(--color-ink)] opacity-[0.13] blur-2xl"
        />

        {/* Annotations. Hidden below lg, where they would land on top of the
            garment instead of beside it. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
          <div className="relative mx-auto h-full max-w-[82rem] px-4 sm:px-6">
            <dl>
              {callouts.slice(0, SLOTS.length).map((callout, i) => (
                <div key={callout.label} className={`absolute max-w-[14rem] ${SLOTS[i]}`}>
                  <dt className="meta text-[var(--color-ink-faint)]">{callout.label}</dt>
                  <dd className="measure mt-1 text-[length:var(--text-meta)] leading-snug text-[var(--color-ink)]/85">
                    {callout.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {unsupported && (
          <div className="absolute inset-0 grid place-items-center px-6">
            <p className="measure max-w-[30ch] text-center text-[var(--color-ink-soft)]">
              {id
                ? 'Model 3D butuh WebGL. Spesifikasinya ada di bawah.'
                : 'The 3D model needs WebGL. The specification is below.'}
            </p>
          </div>
        )}
      </div>

      {/* Ground floor: who this is, what it costs, and the way in. */}
      <div className="relative z-10 mx-auto grid w-full max-w-[82rem] gap-6 px-4 pb-6 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          {/* No eyebrow above this name. "Fitting Room — 01/03" was a label
              about the page, not about the garment, and it sat in the position
              the eye reads first. */}
          <p className="display text-[length:var(--text-title)] leading-[1.05] font-medium">
            {product.title}
          </p>
          <p className="measure mt-1.5 text-[var(--color-ink-soft)]">
            {formatMoney(product.priceRange.min)}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href={localePath(locale, `/products/${product.handle}`)}
              className="bg-[var(--color-ink)] px-6 py-3 text-[length:var(--text-meta)] font-medium tracking-[0.04em] text-[var(--color-paper)] uppercase transition-transform duration-200 hover:-translate-y-0.5"
            >
              {id ? 'Lihat produk' : 'View product'}
            </Link>

            {sizes.length > 0 && (
              <p className="meta text-[var(--color-ink-faint)]">{sizes.join(' · ')}</p>
            )}

            <button
              type="button"
              onClick={() => setTechnical((t) => !t)}
              aria-pressed={technical}
              className="meta border-b border-[var(--color-rule-strong)] pb-0.5 text-[var(--color-ink-soft)] transition-colors hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
            >
              {id ? 'Konstruksi' : 'Construction'}
            </button>
          </div>
        </div>

        <p className="meta max-w-[26ch] tracking-normal text-[var(--color-ink-faint)] normal-case lg:text-right">
          {id
            ? 'Render 3D, bukan foto produk. Geser untuk memutar.'
            : 'A 3D render, not a photograph. Drag to turn it.'}
        </p>
      </div>

      {/* Switcher. Thin rules, numbers, no boxes — the same grammar as the
          split charts elsewhere on the site. */}
      <ul className="relative z-10 mx-auto grid w-full max-w-[82rem] grid-cols-3 px-4 pb-5 sm:px-6">
        {products.map((item, i) => (
          <li key={item.handle}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-current={i === index ? 'true' : undefined}
              className={`relative w-full pt-3.5 pr-3 pb-1 text-left transition-colors ${
                i === index
                  ? 'text-[var(--color-ink)]'
                  : 'text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-px ${
                  i === index ? 'bg-[var(--color-ink)]' : 'bg-[var(--color-rule-strong)]'
                }`}
              />
              {/* Unnumbered. Three garments shown side by side are a choice,
                  not a sequence, and 01/02/03 implied an order that does not
                  exist. */}
              <span className="block text-[length:var(--text-meta)] leading-snug sm:text-[length:var(--text-body)]">
                {item.title}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
