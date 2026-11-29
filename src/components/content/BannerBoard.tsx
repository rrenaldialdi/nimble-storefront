import Image from 'next/image';
import Link from 'next/link';

import type { Banner } from '@/lib/content';
import { localePath, type Locale } from '@/lib/i18n/config';

/**
 * Campaign banners, authored in Shopify admin.
 *
 * They sit on the same white ground as everything else and carry their weight
 * through photography and one line of display type — not through a coloured
 * panel. A banner that has to shout to be noticed is competing with the
 * product, and on this site the product is the only thing allowed to.
 *
 * The primary slot is a single wide card; secondary banners run two-up beneath
 * it. The client controls which is which from the `placement` field, so adding
 * a second campaign is admin work rather than a deploy.
 */

function href(value: string | null, locale: Locale): string | null {
  if (!value) return null;
  return /^https?:/i.test(value) ? value : localePath(locale, value);
}

function Cta({ label }: { label: string }) {
  return (
    <span className="meta mt-5 inline-flex items-center gap-2 border-b border-[var(--color-ink)] pb-1 text-[var(--color-ink)]">
      {label}
      <span aria-hidden="true">→</span>
    </span>
  );
}

function PrimaryBanner({ banner, locale }: { banner: Banner; locale: Locale }) {
  const link = href(banner.href, locale);

  const inner = (
    <div className="group grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14">
      {banner.image && (
        <div className="relative aspect-4/3 w-full overflow-hidden bg-[var(--color-paper-sunk)] md:aspect-3/2">
          <Image
            src={banner.image.url}
            alt={banner.image.altText}
            fill
            sizes="(min-width: 768px) 52vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        </div>
      )}

      <div>
        <h2 className="display max-w-[16ch] text-[length:var(--text-title)] leading-[1.1] font-medium text-balance">
          {banner.heading}
        </h2>
        {banner.body && (
          <p className="mt-4 max-w-[42ch] text-[length:var(--text-body)] text-[var(--color-ink-soft)]">
            {banner.body}
          </p>
        )}
        {link && banner.ctaLabel && <Cta label={banner.ctaLabel} />}
      </div>
    </div>
  );

  return link ? (
    <Link href={link} className="block focus-visible:outline-offset-4">
      {inner}
    </Link>
  ) : (
    inner
  );
}

function SecondaryBanner({ banner, locale }: { banner: Banner; locale: Locale }) {
  const link = href(banner.href, locale);

  const inner = (
    <div className="group">
      {banner.image && (
        <div className="relative aspect-4/5 w-full overflow-hidden bg-[var(--color-paper-sunk)]">
          <Image
            src={banner.image.url}
            alt={banner.image.altText}
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        </div>
      )}
      <h3 className="display mt-5 text-[length:var(--text-lead)] font-medium">{banner.heading}</h3>
      {banner.body && (
        <p className="mt-2 max-w-[38ch] text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-soft)]">
          {banner.body}
        </p>
      )}
      {link && banner.ctaLabel && <Cta label={banner.ctaLabel} />}
    </div>
  );

  return link ? (
    <Link href={link} className="block focus-visible:outline-offset-4">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function BannerBoard({ banners, locale }: { banners: Banner[]; locale: Locale }) {
  if (banners.length === 0) return null;

  const primary = banners.filter((b) => b.placement === 'home-primary');
  const secondary = banners.filter((b) => b.placement !== 'home-primary');

  return (
    <section className="mx-auto max-w-[82rem] px-4 py-20 sm:px-6">
      {primary.map((banner) => (
        <PrimaryBanner key={banner.id} banner={banner} locale={locale} />
      ))}

      {secondary.length > 0 && (
        <div
          className={`grid gap-10 sm:gap-8 ${primary.length > 0 ? 'mt-20' : ''} ${
            secondary.length > 1 ? 'sm:grid-cols-2' : 'sm:max-w-[32rem]'
          }`}
        >
          {secondary.map((banner) => (
            <SecondaryBanner key={banner.id} banner={banner} locale={locale} />
          ))}
        </div>
      )}
    </section>
  );
}
