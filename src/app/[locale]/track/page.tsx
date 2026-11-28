import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { TrackingForm } from '@/components/tracking/TrackingForm';
import { isLocale, LOCALES, LOCALE_TAGS, localePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);

  return {
    title: dict.track.title,
    alternates: {
      canonical: localePath(locale, '/track'),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_TAGS[l], localePath(l, '/track')])),
    },
    // A tracking result is personal. Keep the page out of the index entirely.
    robots: { index: false, follow: false },
  };
}

export default async function TrackPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[52rem] px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-[length:var(--text-title)] font-bold tracking-[var(--tracking-display)]">
        {dict.track.title}
      </h1>
      <p className="mt-3 max-w-[55ch] text-[var(--color-ink-soft)]">{dict.track.intro}</p>

      <div className="mt-10">
        <TrackingForm locale={locale} dict={dict} />
      </div>
    </div>
  );
}
