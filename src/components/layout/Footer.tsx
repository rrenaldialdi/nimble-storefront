import Link from 'next/link';

import { Monogram } from '@/components/brand/Monogram';
import { Wordmark } from '@/components/brand/Wordmark';
import { localePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-[var(--color-rule)]">
      <div className="mx-auto max-w-[82rem] px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <Monogram title={null} className="h-8 w-8 text-[var(--color-ink)]" />
              <Wordmark />
            </div>
            <p className="meta mt-1 tracking-normal normal-case">Kab. Tangerang, Indonesia</p>
          </div>

          <nav aria-label={dict.nav.menu} className="flex flex-col gap-2">
            <Link href={localePath(locale, '/shop')} className="meta hover:text-[var(--color-ink)]">
              {dict.nav.shop}
            </Link>
            <Link
              href={localePath(locale, '/track')}
              className="meta hover:text-[var(--color-ink)]"
            >
              {dict.nav.track}
            </Link>
          </nav>
        </div>

        <p className="meta mt-10 border-t border-[var(--color-rule)] pt-4 tracking-normal normal-case">
          © {year} NIMBLE Running
        </p>
      </div>
    </footer>
  );
}
