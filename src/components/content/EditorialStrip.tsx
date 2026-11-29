import Image from 'next/image';
import Link from 'next/link';

import type { Editorial } from '@/lib/content';
import { localePath, type Locale } from '@/lib/i18n/config';

/**
 * Lookbook and article cards.
 *
 * This is where the photoshoot the client wants to publish lands. Each entry is
 * a metaobject, so a new one is an admin entry with an image and two fields —
 * the thing they asked whether they could do themselves.
 */
export function EditorialStrip({
  editorials,
  locale,
  heading,
}: {
  editorials: Editorial[];
  locale: Locale;
  heading: string;
}) {
  if (editorials.length === 0) return null;

  return (
    <section className="mx-auto max-w-[82rem] px-4 py-20 sm:px-6">
      <h2 className="display border-t border-[var(--color-ink)] pt-3 pb-10 text-[length:var(--text-lead)] font-medium">
        {heading}
      </h2>

      <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {editorials.map((entry) => {
          const link = entry.href
            ? /^https?:/i.test(entry.href)
              ? entry.href
              : localePath(locale, entry.href)
            : null;

          const body = (
            <>
              {entry.image && (
                <div className="relative aspect-3/2 w-full overflow-hidden bg-[var(--color-paper-sunk)]">
                  <Image
                    src={entry.image.url}
                    alt={entry.image.altText}
                    fill
                    sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </div>
              )}
              <h3 className="mt-4 text-[length:var(--text-row)] font-medium">{entry.title}</h3>
              {entry.excerpt && (
                <p className="mt-1.5 max-w-[46ch] text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-soft)]">
                  {entry.excerpt}
                </p>
              )}
            </>
          );

          return (
            <li key={entry.id} className="group">
              {link ? (
                <Link href={link} className="block focus-visible:outline-offset-4">
                  {body}
                </Link>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
