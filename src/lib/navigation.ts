import { categoriesInGroup, type Group } from '@/lib/collections';
import { categoryLabel, type CategorySlug, type Gender } from '@/lib/taxonomy';
import type { Locale } from '@/lib/i18n/config';

/**
 * The shop menu.
 *
 * Seven top-level items — Men, Women, Unisex, Accessories, Featured, Shop,
 * Track Order — made the header a list of peers with no hierarchy, and two of
 * them did not belong: "Featured" was a grouping invented for the menu, and
 * "Track Order" is a post-purchase utility that was asking to be scanned
 * alongside the places to browse.
 *
 * It is now one Shop menu holding every way into the catalogue, and the
 * merchandising edits beside it, because those are the things a shopper
 * arrives looking for by name. Track Order moved to the utilities on the
 * right, with the language switch and the cart.
 *
 * Depth stops at the group. Category-level filtering lives on the shop page
 * itself, which is the right split: a menu is for browsing, chips are for
 * refining, and a menu that tries to do both ends up listing forty links.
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
 * Slugs stay English in every locale so a link shared between an Indonesian
 * and an English reader survives the language switch.
 */
export const EDITS = ['new', 'back-in-stock', 'sale'] as const;
export type Edit = (typeof EDITS)[number];

const EDIT_LABELS: Record<Edit, { en: string; id: string }> = {
  new: { en: 'New', id: 'Baru' },
  'back-in-stock': { en: 'Restock', id: 'Restock' },
  sale: { en: 'Sale', id: 'Diskon' },
};

function t(entry: { en: string; id: string }, locale: Locale): string {
  return locale === 'id' ? entry.id : entry.en;
}

export function editLabel(edit: Edit, locale: Locale): string {
  return t(EDIT_LABELS[edit], locale);
}

export function genderLabel(gender: Gender, locale: Locale): string {
  return t(GENDER_LABELS[gender], locale);
}

export function groupLabel(group: Group, locale: Locale): string {
  return t(GROUP_LABELS[group], locale);
}

/** The single Shop mega-menu: one column per audience, plus accessories. */
export function buildShopMenu(locale: Locale, shopPath: string): NavSection {
  const all = locale === 'id' ? 'Semua' : 'All';

  const genderColumns: NavColumn[] = (['mens', 'womens', 'unisex'] as Gender[]).map((gender) => ({
    heading: genderLabel(gender, locale),
    links: [
      { label: all, href: `${shopPath}?gender=${gender}` },
      ...(['top', 'bottom'] as Group[]).map((group) => ({
        label: groupLabel(group, locale),
        href: `${shopPath}?gender=${gender}&group=${group}`,
      })),
    ],
  }));

  const accessories: NavColumn = {
    heading: groupLabel('accessories', locale),
    links: [
      { label: all, href: `${shopPath}?group=accessories` },
      ...categoriesInGroup('accessories')
        .filter((category: CategorySlug) => category !== 'accessories')
        .map((category) => ({
          label: categoryLabel(category, locale),
          href: `${shopPath}?cat=${category}`,
        })),
    ],
  };

  return {
    label: locale === 'id' ? 'Belanja' : 'Shop',
    href: shopPath,
    columns: [...genderColumns, accessories],
  };
}

/** The edits, as top-level siblings of Shop. */
export function buildEditLinks(locale: Locale, shopPath: string): NavLink[] {
  return EDITS.map((edit) => ({
    label: editLabel(edit, locale),
    href: `${shopPath}?collection=${edit}`,
  }));
}
