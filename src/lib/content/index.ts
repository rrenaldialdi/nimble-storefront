import 'server-only';

import { hasLiveStore } from '@/lib/env';
import type { Locale } from '@/lib/i18n/config';
import { storefrontFetch } from '@/lib/shopify/client';
import { LIST_METAOBJECTS } from '@/lib/shopify/queries';
import { fixtureAnnouncements, fixtureBanners, fixtureEditorials } from './fixtures';
import { normalizeAnnouncement, normalizeBanner, normalizeEditorial } from './normalize';
import { current, live } from './schedule';
import { CONTENT_TYPES, type Announcement, type Banner, type BannerPlacement, type Editorial } from './types';

/**
 * The content API.
 *
 * Same contract as `lib/shopify`: every function answers whether or not a store
 * is configured, so the site is reviewable today and connecting Shopify is an
 * env-var change. Scheduling is applied here rather than in a component,
 * because a component that filters by date renders differently on the server
 * and on the client and ends up with a hydration mismatch.
 */

export type { Announcement, Banner, BannerPlacement, Editorial, SiteContent } from './types';
export { isLive, live, current } from './schedule';

/**
 * One hour.
 *
 * Content is not stock. An hour of staleness on a banner is invisible, and the
 * webhook revalidates by tag the moment a metaobject is saved, so a client
 * publishing a promo does not wait for it.
 */
const CONTENT_REVALIDATE_SECONDS = 3600;

/** Cache tag for everything authored as a metaobject. */
export const CONTENT_TAG = 'content';

const LANGUAGE: Record<Locale, string> = { id: 'ID', en: 'EN' };

async function metaobjects(type: string, locale: Locale, first = 25): Promise<unknown[]> {
  const data = await storefrontFetch<{ metaobjects: { nodes: unknown[] } }>({
    query: LIST_METAOBJECTS,
    variables: { type, first, language: LANGUAGE[locale] },
    tags: [CONTENT_TAG, `content:${type}`],
    revalidate: CONTENT_REVALIDATE_SECONDS,
  });
  return data.metaobjects.nodes;
}

/**
 * Content is optional by nature. A metaobject type the client has not created
 * yet makes the Storefront API reject the query, and an announcement bar is not
 * worth a 500 on the homepage, so a failure degrades to nothing on screen and a
 * line in the server log.
 */
async function safely<T>(what: string, load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    console.error('[content] could not load', what, error instanceof Error ? error.message : error);
    return fallback;
  }
}

function notNull<T>(value: T | null): value is T {
  return value !== null;
}

export async function getAnnouncement(
  locale: Locale,
  now: Date = new Date(),
): Promise<Announcement | null> {
  if (!hasLiveStore()) return current(fixtureAnnouncements(locale), now);

  return safely(
    'announcements',
    async () => {
      const nodes = await metaobjects(CONTENT_TYPES.announcement, locale, 10);
      return current(nodes.map(normalizeAnnouncement).filter(notNull), now);
    },
    null,
  );
}

export async function getBanners(
  locale: Locale,
  options: { placement?: BannerPlacement; now?: Date } = {},
): Promise<Banner[]> {
  const now = options.now ?? new Date();

  const shape = (all: Banner[]) =>
    live(all, now)
      .filter((banner) => !options.placement || banner.placement === options.placement)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.handle.localeCompare(b.handle));

  if (!hasLiveStore()) return shape(fixtureBanners(locale));

  return safely(
    'banners',
    async () => {
      const nodes = await metaobjects(CONTENT_TYPES.banner, locale);
      return shape(nodes.map(normalizeBanner).filter(notNull));
    },
    [],
  );
}

export async function getEditorials(
  locale: Locale,
  options: { first?: number; now?: Date } = {},
): Promise<Editorial[]> {
  const now = options.now ?? new Date();
  const first = options.first ?? 6;

  const shape = (all: Editorial[]) =>
    live(all, now)
      // Newest first. An entry with no publish date sorts last rather than
      // jumping to the top on a falsy date comparison.
      .sort((a, b) => (Date.parse(b.publishedAt ?? '') || 0) - (Date.parse(a.publishedAt ?? '') || 0))
      .slice(0, first);

  if (!hasLiveStore()) return shape(fixtureEditorials(locale));

  return safely(
    'editorials',
    async () => {
      const nodes = await metaobjects(CONTENT_TYPES.editorial, locale);
      return shape(nodes.map(normalizeEditorial).filter(notNull));
    },
    [],
  );
}
