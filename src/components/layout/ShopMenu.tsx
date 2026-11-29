'use client';

import Link from 'next/link';

import { buildEditLinks, buildShopMenu } from '@/lib/navigation';
import { localePath, type Locale } from '@/lib/i18n/config';

/**
 * Primary navigation.
 *
 * Four destinations, which is the most a header can offer before it stops
 * being scanned and starts being read: Shop, and the three edits a shopper
 * arrives asking for by name.
 *
 * The Shop label is a real link, not a button that only opens a panel, so a
 * tap on a phone — where there is no hover — lands on the catalogue instead of
 * doing nothing. The panel is an enhancement over a destination that already
 * works, and it opens on `:focus-within` as well as `:hover`, so it is
 * keyboard reachable with no state to get stuck open.
 */
export function ShopMenu({ locale }: { locale: Locale }) {
  const shopPath = localePath(locale, '/shop');
  const shop = buildShopMenu(locale, shopPath);
  const edits = buildEditLinks(locale, shopPath);

  return (
    <ul className="hidden items-center gap-6 lg:flex">
      <li className="group relative">
        <Link
          href={shop.href}
          className="meta block py-2 whitespace-nowrap text-[var(--color-ink)] hover:text-[var(--color-ink)]"
        >
          {shop.label}
        </Link>

        {/* A hairline, not a shadow. On a white ground a drop shadow is the
            only soft edge on the page and reads as a different material. */}
        <div className="invisible absolute top-full left-0 z-50 border border-[var(--color-rule)] bg-[var(--color-paper)] px-7 py-6 opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 motion-reduce:transition-none">
          <div className="flex gap-10">
            {shop.columns.map((column) => (
              <div key={column.heading} className="min-w-[7.5rem]">
                <p className="meta pb-2.5 text-[var(--color-ink-faint)]">{column.heading}</p>
                <ul className="border-t border-[var(--color-rule)] pt-1">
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

      {edits.map((edit) => (
        <li key={edit.href}>
          <Link
            href={edit.href}
            className="meta block py-2 whitespace-nowrap hover:text-[var(--color-ink)]"
          >
            {edit.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
