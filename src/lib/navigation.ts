import { categoriesInGroup, type Group } from '@/lib/collections';
import { categoryLabel, type CategorySlug, type Gender } from '@/lib/taxonomy';
import type { Locale } from '@/lib/i18n/config';

/**
 * The shop menu.
 *
 * Built from the taxonomy rather than hand-listed, so a category added to
 * `CATEGORIES` appears in the menu without anyone remembering to add it here.
 * The reference storefronts the client sent both drive their mega-menus from
 * collections the same way.
 *
 * The URL is the state: every entry resolves to a `/shop` query that is a real,
 * linkable, indexable page. Nothing here opens a client-side filter panel.
 */

export interface NavLink {
  label: string;
  href: string;
}

export interface NavColumn {
  heading: string;
  links: NavLink[];
}

export interface NavSection {
  /** Top-level label, e.g. "Pria". */
  label: string;
  href: string;
  columns: NavColumn[];
}

const GENDER_LABELS: Record<Gender, { en: string; id: string }> = {
  mens: { en: 'Men', id: 'Pria' },
  womens: { en: 'Women', id: 'Wanita' },
  unisex: { en: 'Unisex', id: 'Unisex' },
};

const GROUP_LABELS: Record<Group, { en: string; id: string }> = {
  top: { en: 'Top', id: 'Atasan' },
  bottom: { en: 'Bottom', id: 'Bawahan' },
  accessories: { en: 'Accessories', id: 'Aksesoris' },
};

/**
 * The computed and flagged entries.
 *
 * Separate from the gender sections because they cut across them: a sale item
 * is still a men's bottom. Their slugs are stable English regardless of locale
 * so a shared link survives a language switch.
 */
export const EDITS = ['new', 'back-in-stock', 'sale'] as const;
export type Edit = (typeof EDITS)[number];

const EDIT_LABELS: Record<Edit, { en: string; id: string }> = {
  new: { en: 'New Collection', id: 'Koleksi Baru' },
  'back-in-stock': { en: 'Back in Stock', id: 'Restock' },
  sale: { en: 'Sale', id: 'Diskon' },
};

export function editLabel(edit: Edit, locale: Locale): string {
  return EDIT_LABELS[edit][locale === 'id' ? 'id' : 'en'];
}

function t(entry: { en: string; id: string }, locale: Locale): string {
  return locale === 'id' ? entry.id : entry.en;
}

/** Exported so a filtered shop page can name what it is showing. */
export function genderLabel(gender: Gender, locale: Locale): string {
  return t(GENDER_LABELS[gender], locale);
}

export function groupLabel(group: Group, locale: Locale): string {
  return t(GROUP_LABELS[group], locale);
}

/** Builds the shop menu for a locale. `shopPath` is the localised `/shop` URL. */
export function buildShopMenu(locale: Locale, shopPath: string): NavSection[] {
  const wearable: Group[] = ['top', 'bottom'];

  const genderSections: NavSection[] = (['mens', 'womens', 'unisex'] as Gender[]).map((gender) => ({
    label: t(GENDER_LABELS[gender], locale),
    href: `${shopPath}?gender=${gender}`,
    columns: wearable.map((group) => ({
      heading: t(GROUP_LABELS[group], locale),
      links: [
        {
          label: locale === 'id' ? 'Semua' : 'All',
          href: `${shopPath}?gender=${gender}&group=${group}`,
        },
        ...categoriesInGroup(group).map((category: CategorySlug) => ({
          label: categoryLabel(category, locale),
          href: `${shopPath}?gender=${gender}&cat=${category}`,
        })),
      ],
    })),
  }));

  const accessories: NavSection = {
    label: t(GROUP_LABELS.accessories, locale),
    href: `${shopPath}?group=accessories`,
    columns: [
      {
        heading: t(GROUP_LABELS.accessories, locale),
        links: categoriesInGroup('accessories').map((category) => ({
          label: categoryLabel(category, locale),
          href: `${shopPath}?cat=${category}`,
        })),
      },
    ],
  };

  const edits: NavSection = {
    label: locale === 'id' ? 'Sorotan' : 'Featured',
    href: `${shopPath}?collection=new`,
    columns: [
      {
        heading: locale === 'id' ? 'Sorotan' : 'Featured',
        links: EDITS.map((edit) => ({
          label: editLabel(edit, locale),
          href: `${shopPath}?collection=${edit}`,
        })),
      },
    ],
  };

  return [...genderSections, accessories, edits];
}
