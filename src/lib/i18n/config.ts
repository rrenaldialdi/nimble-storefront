/**
 * Locale configuration.
 *
 * Indonesian is the default and sits at the root (`/`), because the overwhelming
 * majority of traffic is domestic and a redirect on every entry costs real
 * conversion. English is prefixed (`/en`).
 */

export const LOCALES = ['id', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'id';

export const LOCALE_LABELS: Record<Locale, string> = {
  id: 'Bahasa Indonesia',
  en: 'English',
};

/** Short label for the switcher itself, where space is tight. */
export const LOCALE_SHORT: Record<Locale, string> = {
  id: 'ID',
  en: 'EN',
};

/** BCP 47 tags for `<html lang>`, Intl, and hreflang. */
export const LOCALE_TAGS: Record<Locale, string> = {
  id: 'id-ID',
  en: 'en-ID',
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/**
 * Builds a path for a locale. The default locale has no prefix, so
 * `localePath('id', '/shop')` is `/shop` and `localePath('en', '/shop')` is
 * `/en/shop`. Keeping this in one function is what stops `/id/shop` leaking out.
 */
export function localePath(locale: Locale, path: string): string {
  const normalised = path.startsWith('/') ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) return normalised;
  return `/${locale}${normalised === '/' ? '' : normalised}`;
}

/** Strips a locale prefix from a pathname, for the language switcher. */
export function stripLocale(pathname: string): { locale: Locale; path: string } {
  const segments = pathname.split('/').filter(Boolean);
  const first = segments[0];
  if (first && isLocale(first) && first !== DEFAULT_LOCALE) {
    return { locale: first, path: `/${segments.slice(1).join('/')}` };
  }
  return { locale: DEFAULT_LOCALE, path: pathname || '/' };
}
