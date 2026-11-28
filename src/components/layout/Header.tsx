'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Monogram } from '@/components/brand/Monogram';
import { Wordmark } from '@/components/brand/Wordmark';
import { useCart } from '@/components/cart/CartProvider';
import { LOCALES, LOCALE_SHORT, localePath, stripLocale, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * Header.
 *
 * Two rows on phones, one on tablets and up. The split into rows is deliberate
 * rather than a wrap: at 360px a single row forces either a hamburger — which
 * buries two links behind a tap — or truncation. Two honest rows cost 28px and
 * keep every destination visible.
 */

export function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { cart, open } = useCart();
  const pathname = usePathname();
  const count = cart?.totalQuantity ?? 0;

  // The switcher must land on the same page in the other language.
  const { path: barePath } = stripLocale(pathname);

  const links = [
    { href: '/shop', label: dict.nav.shop },
    { href: '/track', label: dict.nav.track },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/92 backdrop-blur-sm">
      <div className="mx-auto max-w-[82rem] px-4 sm:px-6">
        <div className="flex items-center gap-4 py-3">
          <Link
            href={localePath(locale, '/')}
            aria-label="NIMBLE Running"
            className="flex shrink-0 items-center gap-2.5"
          >
            <Monogram title={null} className="h-7 w-7 text-[var(--color-ink)]" />
            <Wordmark />
          </Link>

          <nav aria-label={dict.nav.menu} className="hidden items-center gap-5 sm:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={localePath(locale, link.href)}
                className="meta whitespace-nowrap hover:text-[var(--color-ink)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex shrink-0 items-center gap-3 sm:gap-4">
            <div className="flex items-center" role="group" aria-label={dict.common.language}>
              {LOCALES.map((l) => (
                <Link
                  key={l}
                  href={localePath(l, barePath)}
                  hrefLang={l}
                  aria-current={l === locale ? 'true' : undefined}
                  className={
                    l === locale
                      ? 'meta bg-[var(--color-signal)] px-1.5 py-0.5 text-[var(--color-on-signal)]'
                      : 'meta px-1.5 py-0.5 hover:text-[var(--color-ink)]'
                  }
                >
                  {LOCALE_SHORT[l]}
                </Link>
              ))}
            </div>

            <button
              type="button"
              onClick={open}
              aria-label={`${dict.nav.cart} (${count})`}
              className="meta whitespace-nowrap hover:text-[var(--color-ink)]"
            >
              <span className="hidden sm:inline">{dict.nav.cart}</span>
              <span className="num ms-0 text-[var(--color-ink)] sm:ms-1.5">
                [{String(count).padStart(2, '0')}]
              </span>
            </button>
          </div>
        </div>

        <nav
          aria-label={dict.nav.menu}
          className="flex items-center gap-5 border-t border-[var(--color-rule)] py-2 sm:hidden"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={localePath(locale, link.href)}
              className="meta whitespace-nowrap hover:text-[var(--color-ink)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
