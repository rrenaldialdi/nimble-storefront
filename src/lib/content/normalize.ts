import type { Image } from '@/lib/shopify/types';
import type { Announcement, Banner, BannerPlacement, Editorial } from './types';

/**
 * Metaobject responses into content.
 *
 * Shopify returns a metaobject's fields as a flat array of `{ key, value }`,
 * where `value` is always a string no matter what the field's type says, and a
 * field that has never been filled in is absent rather than null. Every reader
 * below assumes a merchandiser is mid-edit: a missing field degrades the item,
 * and only a missing *heading* drops it, because a banner with no words is not
 * a banner.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = any;
/* eslint-enable @typescript-eslint/no-explicit-any */

interface FieldBag {
  text(key: string): string | null;
  bool(key: string): boolean;
  int(key: string, fallback: number): number;
  date(key: string): string | null;
  image(key: string, fallbackAlt: string): Image | null;
}

function fields(raw: Raw): FieldBag {
  const byKey = new Map<string, Raw>();
  if (Array.isArray(raw?.fields)) {
    for (const field of raw.fields) {
      if (field?.key) byKey.set(field.key, field);
    }
  }

  const text = (key: string): string | null => {
    const value = byKey.get(key)?.value;
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  };

  return {
    text,
    bool: (key) => text(key) === 'true',
    int: (key, fallback) => {
      const parsed = Number.parseInt(text(key) ?? '', 10);
      return Number.isFinite(parsed) ? parsed : fallback;
    },
    date: (key) => {
      const value = text(key);
      if (!value) return null;
      // A date field a merchandiser typed into by hand can be anything.
      // An unparseable one becomes "no constraint" rather than a crash.
      return Number.isFinite(Date.parse(value)) ? value : null;
    },
    image: (key, fallbackAlt) => {
      const image = byKey.get(key)?.reference?.image;
      if (!image?.url) return null;
      return {
        url: image.url,
        altText: typeof image.altText === 'string' && image.altText.trim() ? image.altText : fallbackAlt,
        width: Number(image.width) || 1200,
        height: Number(image.height) || 1500,
      };
    },
  };
}

/**
 * Internal links are stored as paths so the content survives a domain change,
 * but a merchandiser will paste a full URL sooner or later. An external URL is
 * kept as-is; anything else is normalised to a leading slash.
 */
function href(value: string | null): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return value.startsWith('/') ? value : `/${value}`;
}

const PLACEMENTS = new Set<BannerPlacement>(['home-primary', 'home-secondary', 'shop']);

export function normalizeAnnouncement(raw: Raw): Announcement | null {
  const f = fields(raw);
  const message = f.text('message');
  if (!message) return null;
  return {
    id: String(raw.id),
    message,
    href: href(f.text('link')),
    startsAt: f.date('starts_at'),
    endsAt: f.date('ends_at'),
  };
}

export function normalizeBanner(raw: Raw): Banner | null {
  const f = fields(raw);
  const heading = f.text('heading');
  if (!heading) return null;

  const placement = f.text('placement');
  return {
    id: String(raw.id),
    handle: String(raw.handle ?? ''),
    heading,
    body: f.text('body'),
    image: f.image('image', heading),
    href: href(f.text('link')),
    ctaLabel: f.text('cta_label'),
    // An unknown placement goes to the secondary slot rather than vanishing:
    // a banner the client published and cannot find is a support message.
    placement:
      placement && PLACEMENTS.has(placement as BannerPlacement)
        ? (placement as BannerPlacement)
        : 'home-secondary',
    sortOrder: f.int('sort_order', 100),
    startsAt: f.date('starts_at'),
    endsAt: f.date('ends_at'),
  };
}

export function normalizeEditorial(raw: Raw): Editorial | null {
  const f = fields(raw);
  const title = f.text('title');
  if (!title) return null;
  return {
    id: String(raw.id),
    handle: String(raw.handle ?? ''),
    title,
    excerpt: f.text('excerpt'),
    image: f.image('image', title),
    href: href(f.text('link')),
    publishedAt: f.date('published_at'),
    startsAt: f.date('starts_at'),
    endsAt: f.date('ends_at'),
  };
}
