import { NextResponse, type NextRequest } from 'next/server';

import { DEFAULT_LOCALE, LOCALES } from '@/lib/i18n/config';

/**
 * Locale routing (Next 16 proxy convention, formerly middleware).
 *
 * Indonesian is the default and lives at clean, unprefixed URLs (`/shop`).
 * English is prefixed (`/en/shop`). Internally both resolve to `app/[locale]`,
 * so there is one set of route files rather than two.
 *
 * `/id/shop` redirects to `/shop` rather than rendering. Two URLs serving one
 * page splits ranking signals and is the bug this guard exists to prevent.
 */

const PREFIXED_LOCALES = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);

export default function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  // The default locale must never appear in a URL.
  if (pathname === `/${DEFAULT_LOCALE}` || pathname.startsWith(`/${DEFAULT_LOCALE}/`)) {
    const stripped = pathname.slice(DEFAULT_LOCALE.length + 1) || '/';
    return NextResponse.redirect(new URL(`${stripped}${search}`, request.url), 308);
  }

  // Already carries a real locale prefix: render it as-is.
  if (PREFIXED_LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) {
    return NextResponse.next();
  }

  // Everything else is Indonesian. Rewrite, not redirect, so the URL stays clean.
  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === '/' ? '' : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Everything except API routes, Next internals, and files with an extension.
  matcher: ['/((?!api|_next/static|_next/image|fixtures|.*\\.[\\w]+$).*)'],
};
