'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import type { Announcement } from '@/lib/content';
import { localePath, type Locale } from '@/lib/i18n/config';

/**
 * The promo strip above the header.
 *
 * It is a stated dark block in both colour schemes — the same decision the
 * stage makes — so it reads as chrome rather than as a section of the studio.
 * There is exactly one at a time: a stack of bars is how a storefront ends up
 * pushing its own product below the fold.
 *
 * Dismissal is per browser tab and deliberately not remembered for longer. A
 * promo the customer waved away in March should still be visible when they
 * come back in April for the next one.
 */

const DISMISS_KEY = 'nimble.announcement.dismissed';

export function AnnouncementBar({
  announcement,
  locale,
  dismissLabel,
}: {
  announcement: Announcement;
  locale: Locale;
  dismissLabel: string;
}) {
  // Rendered open on the server and on the first client paint, then closed if
  // this tab already dismissed it. Reading storage during render would make the
  // two disagree and trip hydration.
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === announcement.id) setDismissed(true);
    } catch {
      /* private mode, blocked storage — the bar simply stays up */
    }
  }, [announcement.id]);

  if (dismissed) return null;

  const close = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, announcement.id);
    } catch {
      /* nothing to do; the bar is closed for this view either way */
    }
  };

  const message = (
    <span className="meta text-[var(--color-on-dark)] normal-case">{announcement.message}</span>
  );

  return (
    <aside className="bg-[var(--color-dark-ground)]">
      <div className="mx-auto flex max-w-[82rem] items-center gap-4 px-4 py-2 sm:px-6">
        <div className="flex-1 text-center">
          {announcement.href ? (
            <Link
              href={
                /^https?:/i.test(announcement.href)
                  ? announcement.href
                  : localePath(locale, announcement.href)
              }
              className="underline decoration-[var(--color-on-dark)]/40 underline-offset-4 hover:decoration-[var(--color-on-dark)]"
            >
              {message}
            </Link>
          ) : (
            message
          )}
        </div>

        <button
          type="button"
          onClick={close}
          aria-label={dismissLabel}
          className="shrink-0 text-[var(--color-on-dark)]/70 transition-colors hover:text-[var(--color-on-dark)]"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5">
            <path
              d="M3 3l10 10M13 3L3 13"
              stroke="currentColor"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="square"
            />
          </svg>
        </button>
      </div>
    </aside>
  );
}
