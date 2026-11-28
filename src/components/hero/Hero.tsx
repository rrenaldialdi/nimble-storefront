import Link from 'next/link';

import { Wordmark } from '@/components/brand/Wordmark';
import { localePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { ClothCanvas } from './ClothCanvas';

/**
 * Hero.
 *
 * The brand's own halftone screen sits underneath as a static fallback, so a
 * device without WebGL gets a composed image rather than a black rectangle —
 * and the dot field is the logo's material, which makes the fallback look
 * deliberate instead of broken.
 *
 * Type sits on its own layer above the canvas with a gradient scrim, because
 * readable copy over moving imagery is the thing these heroes usually get
 * wrong.
 */
export function Hero({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <section className="relative isolate flex min-h-[86svh] flex-col justify-end overflow-hidden bg-[#10121a] text-[var(--color-paper)]">
      {/* Fallback layer: the monogram's halftone, enlarged. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 opacity-60"
        style={{
          backgroundColor: '#10121a',
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(236,238,245,0.22) 1px, transparent 0)',
          backgroundSize: '14px 14px',
        }}
      />

      <ClothCanvas className="absolute inset-0 -z-10 h-full w-full" />

      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-[5] h-2/3 bg-gradient-to-t from-[#10121a] via-[#10121a]/70 to-transparent"
      />

      <div className="mx-auto w-full max-w-[82rem] px-4 pb-10 sm:px-6 sm:pb-14">
        <h1>
          <Wordmark size="display" className="block" />
          <span className="mt-4 block max-w-[20ch] text-[length:var(--text-title)] leading-[1.05] font-medium tracking-[-0.03em] text-balance">
            {locale === 'id'
              ? 'Dibuat untuk jarak, diukur per inci.'
              : 'Built for distance, measured in inches.'}
          </span>
        </h1>

        <p className="mt-5 max-w-[46ch] text-[length:var(--text-lead)] leading-relaxed text-[var(--color-paper)]/70">
          {locale === 'id'
            ? 'Celana lari, singlet, dan tights yang dijahit di Tangerang. Setiap potongan punya inseam dan tujuannya sendiri.'
            : 'Running shorts, singlets and tights sewn in Tangerang. Every cut has an inseam and a purpose.'}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href={localePath(locale, '/shop')}
            className="bg-[var(--color-signal)] px-7 py-3.5 font-medium text-[var(--color-on-signal)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            {dict.nav.shop}
          </Link>
          <a
            href="#index"
            className="meta border-b border-[var(--color-paper)]/40 pb-1 text-[var(--color-paper)]/80 hover:border-[var(--color-paper)] hover:text-[var(--color-paper)]"
          >
            {dict.home.indexHeading} ↓
          </a>
        </div>
      </div>
    </section>
  );
}
