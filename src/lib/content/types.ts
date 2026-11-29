import type { Image } from '@/lib/shopify/types';

/**
 * Editable page content.
 *
 * None of this is hard-coded in a component, because the client asked the one
 * question that decides the architecture: when a promo runs or a photoshoot
 * lands, can they change it themselves? Everything here is authored as a
 * Shopify metaobject, in the same admin where they already edit products — no
 * second login, no second bill, and no developer in the loop for a banner.
 *
 * See docs/CONTENT.md for the metaobject definitions these map to.
 */

/** A window a piece of content is live for. Both ends optional. */
export interface Schedule {
  /** ISO 8601, or null for "live as soon as it is published". */
  startsAt: string | null;
  /** ISO 8601, or null for "until someone unpublishes it". */
  endsAt: string | null;
}

/**
 * The strip above the header.
 *
 * It has a schedule because the client runs payday, double-date and Black
 * Friday promos. Without one, every promo ends with someone remembering to
 * take the bar down, and the site spends a week advertising a sale that
 * finished.
 */
export interface Announcement extends Schedule {
  id: string;
  message: string;
  /** Where the strip goes when tapped. Null makes it text, not a link. */
  href: string | null;
}

export type BannerPlacement = 'home-primary' | 'home-secondary' | 'shop';

/** A promo or campaign card with artwork. */
export interface Banner extends Schedule {
  id: string;
  handle: string;
  heading: string;
  body: string | null;
  image: Image | null;
  href: string | null;
  ctaLabel: string | null;
  placement: BannerPlacement;
  /** Lower sorts first. Ties fall back to handle, so order is never random. */
  sortOrder: number;
}

/** A lookbook entry or article — the photoshoot the client wants to publish. */
export interface Editorial extends Schedule {
  id: string;
  handle: string;
  title: string;
  excerpt: string | null;
  image: Image | null;
  href: string | null;
  publishedAt: string | null;
}

export interface SiteContent {
  announcement: Announcement | null;
  banners: Banner[];
  editorials: Editorial[];
}

/** Metaobject type handles, exactly as they are defined in Shopify admin. */
export const CONTENT_TYPES = {
  announcement: 'announcement',
  banner: 'banner',
  editorial: 'editorial',
} as const;
