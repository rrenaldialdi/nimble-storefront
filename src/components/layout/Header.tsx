'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Monogram } from '@/components/brand/Monogram';
import { Wordmark } from '@/components/brand/Wordmark';
import { useCart } from '@/components/cart/CartProvider';
import { ShopMenu } from './ShopMenu';
import { LOCALES, LOCALE_SHORT, localePath, stripLocale, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * Header.
 *
 * Two rows on phones, one on tablets and up. The split into rows is deliberate
 * rather than a wrap: at 360px a single row forces either a hamburger — which
 * buries two links behind a tap — or truncation. Two honest rows cost 28px and
 * keep every destination visible.
 *
 * It floats over the stage with no bar and no rule, and takes a ground only
 * once the page has scrolled past it. A permanent bar draws a line across the
 * top of the studio, which is exactly the seam this design is trying not to
 * have; without the scrolled state, though, the links would sit on top of
 * product photography further down the page.
 */

export function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { cart, open } = useCart();
  const pathname = usePathname();
  const count = cart?.totalQuantity ?? 0;

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The switcher must land on the same page in the other language.
  const { path: barePath } = stripLocale(pathname);

  // Browsing destinations live in ShopMenu. These are the small-screen
  // fallback for it, and nothing else: Track Order is a utility and sits on
  // the right with the language switch and the cart, where post-purchase
  // things belong.
  const compactLinks = [
    { href: '/shop', label: dict.nav.shop },
    { href: '/shop?collection=new', label: locale === 'id' ? 'Baru' : 'New' },
    { href: '/shop?collection=sale', label: locale === 'id' ? 'Diskon' : 'Sale' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-300 ${
        scrolled
          ? 'border-b border-[var(--color-rule)] bg-[var(--color-paper)]/92 backdrop-blur-sm'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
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

          <nav aria-label={dict.nav.menu} className="hidden items-center sm:flex">
            <ShopMenu locale={locale} />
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
                      ? 'meta border-b border-[var(--color-ink)] px-1 py-0.5 text-[var(--color-ink)]'
                      : 'meta border-b border-transparent px-1 py-0.5 hover:text-[var(--color-ink)]'
                  }
                >
                  {LOCALE_SHORT[l]}
                </Link>
              ))}
            </div>

            <Link
              href={localePath(locale, '/account')}
              className="meta hidden whitespace-nowrap hover:text-[var(--color-ink)] sm:inline"
            >
              {dict.account.title}
            </Link>

            <Link
              href={localePath(locale, '/track')}
              className="meta hidden whitespace-nowrap hover:text-[var(--color-ink)] lg:inline"
            >
              {dict.nav.track}
            </Link>

            <button
              type="button"
              onClick={open}
              aria-label={`${dict.nav.cart} (${count})`}
              className="meta whitespace-nowrap hover:text-[var(--color-ink)]"
            >
              <span className="hidden sm:inline">{dict.nav.cart}</span>
              <span className="measure ms-0 text-[var(--color-ink)] sm:ms-1.5">({count})</span>
            </button>
          </div>
        </div>

        <nav aria-label={dict.nav.menu} className="flex items-center gap-5 py-2 lg:hidden">
          {compactLinks.map((link) => (
            <Link
              key={link.href}
              href={localePath(locale, link.href)}
              className="meta whitespace-nowrap hover:text-[var(--color-ink)]"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={localePath(locale, '/track')}
            className="meta whitespace-nowrap hover:text-[var(--color-ink)]"
          >
            {dict.nav.track}
          </Link>
          <Link
            href={localePath(locale, '/account')}
            className="meta whitespace-nowrap hover:text-[var(--color-ink)] sm:hidden"
          >
            {dict.account.title}
          </Link>
        </nav>
      </div>
    </header>
  );
}
