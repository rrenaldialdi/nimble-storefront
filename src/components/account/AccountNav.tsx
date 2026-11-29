'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { localePath, stripLocale, type Locale } from '@/lib/i18n/config';

/**
 * Account section navigation.
 *
 * A row of hairline-separated links rather than tabs with a box around them:
 * the rest of the site navigates on rules and weight, and a tab component here
 * would be the only chrome of its kind on the site.
 */
export function AccountNav({
  locale,
  items,
}: {
  locale: Locale;
  items: { href: string; label: string }[];
}) {
  const pathname = usePathname();
  const { path } = stripLocale(pathname);

  return (
    <nav className="border-b border-[var(--color-rule)]">
      <ul className="-mb-px flex flex-wrap gap-6">
        {items.map((item) => {
          const active = path === item.href || path === `${item.href}/`;
          return (
            <li key={item.href}>
              <Link
                href={localePath(locale, item.href)}
                aria-current={active ? 'page' : undefined}
                className={`meta inline-block border-b-2 pb-3 transition-colors ${
                  active
                    ? 'border-[var(--color-ink)] text-[var(--color-ink)]'
                    : 'border-transparent hover:text-[var(--color-ink)]'
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
