import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CartDrawer } from '@/components/cart/CartDrawer';
import { CartProvider } from '@/components/cart/CartProvider';
import { AnnouncementBar } from '@/components/content/AnnouncementBar';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { getAnnouncement } from '@/lib/content';
import { clientEnv } from '@/lib/env';
import { isLocale, LOCALES, LOCALE_TAGS, localePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};

  const description =
    locale === 'id'
      ? 'Apparel lari yang dibuat di Indonesia. Dipilih berdasarkan panjang kaki dan jenis lari.'
      : 'Running apparel made in Indonesia. Chosen by inseam and effort.';

  return {
    metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
    title: {
      default: `${clientEnv.NEXT_PUBLIC_STORE_NAME}`,
      template: `%s — ${clientEnv.NEXT_PUBLIC_STORE_NAME}`,
    },
    description,
    alternates: {
      canonical: localePath(locale, '/'),
      // hreflang, so the two locales are understood as one page in two
      // languages rather than as duplicate content.
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_TAGS[l], localePath(l, '/')])),
    },
    openGraph: {
      type: 'website',
      locale: LOCALE_TAGS[locale],
      siteName: clientEnv.NEXT_PUBLIC_STORE_NAME,
    },
    robots: {
      // Not public yet. Flip at launch — see ROADMAP.
      index: false,
      follow: false,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  // Scheduled content only. Deliberately NOT the signed-in customer: reading
  // the session cookie here would make every page in the app dynamic, and the
  // only thing it would buy is the word on one header link. /account decides
  // what to show once the customer is actually there.
  const announcement = await getAnnouncement(locale);

  return (
    <CartProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:bg-[var(--color-ink)] focus:px-4 focus:py-2 focus:text-[var(--color-paper)]"
      >
        {dict.nav.skipToContent}
      </a>
      {announcement && (
        <AnnouncementBar
          announcement={announcement}
          locale={locale}
          dismissLabel={dict.content.dismiss}
        />
      )}
      <Header locale={locale} dict={dict} />
      <main id="main">{children}</main>
      <Footer locale={locale} dict={dict} />
      <CartDrawer locale={locale} dict={dict} />
    </CartProvider>
  );
}
