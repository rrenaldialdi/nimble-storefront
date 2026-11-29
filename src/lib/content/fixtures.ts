import type { Locale } from '@/lib/i18n/config';
import type { Announcement, Banner, Editorial } from './types';

/**
 * Content fixtures.
 *
 * These stand in for metaobjects until the client's Shopify store exists, and
 * they are written the way a merchandiser would actually write them — a dated
 * promo with a real window, a lookbook entry pointing at a filter that returns
 * products. A fixture that could not have been authored in the admin teaches
 * the wrong thing about what the admin can do.
 *
 * Nothing here invents a claim on the brand's behalf. The promo copy names a
 * mechanic (free shipping over a threshold), not a discount the client has not
 * agreed to run.
 */

type Bilingual = Record<Locale, string>;

const pick = (value: Bilingual, locale: Locale) => value[locale];

interface AnnouncementFixture extends Omit<Announcement, 'message'> {
  message: Bilingual;
}

const ANNOUNCEMENTS: AnnouncementFixture[] = [
  {
    id: 'announcement/free-shipping',
    message: {
      id: 'Gratis ongkir JNE untuk belanja di atas Rp500.000',
      en: 'Free JNE shipping on orders over Rp500.000',
    },
    href: '/shop',
    startsAt: null,
    endsAt: null,
  },
];

interface BannerFixture extends Omit<Banner, 'heading' | 'body' | 'ctaLabel'> {
  heading: Bilingual;
  body: Bilingual | null;
  ctaLabel: Bilingual | null;
}

const BANNERS: BannerFixture[] = [
  {
    id: 'banner/race-day',
    handle: 'race-day',
    heading: { id: 'Siap race', en: 'Race ready' },
    body: {
      id: 'Split 3 inci, parasut daur ulang, kering sebelum kamu sempat mikirin itu.',
      en: 'A 3-inch split, recycled parachute cloth, dry before you think about it.',
    },
    image: {
      url: '/fixtures/agile-3-race-shorts-black.jpg',
      altText: '3D render of the Agile 3" race short in black',
      width: 1000,
      height: 1250,
    },
    href: '/shop?use=race',
    ctaLabel: { id: 'Lihat koleksi race', en: 'See the race kit' },
    placement: 'home-primary',
    sortOrder: 10,
    startsAt: null,
    endsAt: null,
  },
  {
    id: 'banner/restock',
    handle: 'restock',
    heading: { id: 'Kembali ada stok', en: 'Back in stock' },
    body: {
      id: 'Ukuran yang habis duluan, sudah masuk lagi.',
      en: 'The sizes that went first are back on the shelf.',
    },
    image: {
      url: '/fixtures/agile-longsleeve-tee-white-grey.jpg',
      altText: 'The Agile longsleeve tee in white and grey, photographed',
      width: 1000,
      height: 1250,
    },
    href: '/shop?collection=restock',
    ctaLabel: { id: 'Cek stoknya', en: 'Check the shelf' },
    placement: 'home-secondary',
    sortOrder: 20,
    startsAt: null,
    endsAt: null,
  },
];

interface EditorialFixture extends Omit<Editorial, 'title' | 'excerpt'> {
  title: Bilingual;
  excerpt: Bilingual | null;
}

const EDITORIALS: EditorialFixture[] = [
  {
    id: 'editorial/panjang-kaki',
    handle: 'memilih-panjang-kaki',
    title: { id: 'Memilih panjang kaki', en: 'Choosing your inseam' },
    excerpt: {
      id: '3 inci berhenti di setengah paha, 5 inci di atas lutut. Yang membedakan bukan selera, tapi jarak dan cuaca.',
      en: 'Three inches stops at mid-thigh, five above the knee. Distance and weather decide it, not taste.',
    },
    image: {
      url: '/fixtures/agile-2in1-shorts-grey.jpg',
      altText: 'The Agile 2-in-1 short in charcoal, photographed',
      width: 1000,
      height: 1250,
    },
    href: '/shop?cat=shorts',
    publishedAt: '2026-11-10T00:00:00.000Z',
    startsAt: null,
    endsAt: null,
  },
  {
    id: 'editorial/parasut',
    handle: 'kenapa-parasut',
    title: { id: 'Kenapa parasut', en: 'Why parachute cloth' },
    excerpt: {
      id: 'Poliester daur ulang yang ringan dan cepat kering — alasannya ada di struktur anyamannya, bukan di namanya.',
      en: 'Light, quick-drying recycled polyester. The reason is in the weave, not the name.',
    },
    image: {
      url: '/fixtures/movn-5-shorts-black.jpg',
      altText: '3D render of the MOVN 5" short in black',
      width: 1000,
      height: 1250,
    },
    href: '/shop',
    publishedAt: '2026-10-28T00:00:00.000Z',
    startsAt: null,
    endsAt: null,
  },
];

export function fixtureAnnouncements(locale: Locale): Announcement[] {
  return ANNOUNCEMENTS.map((a) => ({ ...a, message: pick(a.message, locale) }));
}

export function fixtureBanners(locale: Locale): Banner[] {
  return BANNERS.map((b) => ({
    ...b,
    heading: pick(b.heading, locale),
    body: b.body ? pick(b.body, locale) : null,
    ctaLabel: b.ctaLabel ? pick(b.ctaLabel, locale) : null,
  }));
}

export function fixtureEditorials(locale: Locale): Editorial[] {
  return EDITORIALS.map((e) => ({
    ...e,
    title: pick(e.title, locale),
    excerpt: e.excerpt ? pick(e.excerpt, locale) : null,
  }));
}
