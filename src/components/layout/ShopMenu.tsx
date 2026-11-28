'use client';

import Link from 'next/link';

import { buildShopMenu } from '@/lib/navigation';
import { localePath, type Locale } from '@/lib/i18n/config';

/**
 * Shop mega-menu.
 *
 * Every top-level label is a real link, not a button that only opens a panel:
 * someone who taps "Pria" on a phone, where there is no hover, lands on the
 * men's catalogue rather than nothing happening. The panel is an enhancement
 * on top of a destination that already works.
 *
 * Opened by `:hover` and `:focus-within` rather than by state, so it is
 * keyboard reachable with no JavaScript doing the work and nothing to get
 * stuck open when focus moves away.
 */
export function ShopMenu({ locale }: { locale: Locale }) {
  const sections = buildShopMenu(locale, localePath(locale, '/shop'));

  return (
    <ul className="hidden items-center gap-5 lg:flex">
      {sections.map((section) => (
        <li key={section.label} className="group relative">
          <Link
            href={section.href}
            className="meta block py-2 whitespace-nowrap hover:text-[var(--color-ink)]"
          >
            {section.label}
          </Link>

          <div
            className="invisible absolute top-full left-0 z-50 translate-y-1 border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 opacity-0 shadow-lg transition-[opacity,transform] duration-150 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none"
            // The panel must stay in the tab order so it can be reached by
            // keyboard; `invisible` keeps it out of the way without removing it.
          >
            <div className="flex gap-8">
              {section.columns.map((column) => (
                <div key={column.heading} className="min-w-[9rem]">
                  <p className="meta pb-2 text-[var(--color-ink-faint)]">{column.heading}</p>
                  <ul className="border-t border-[var(--color-rule)]">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="block py-1.5 text-[length:var(--text-meta)] whitespace-nowrap text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
