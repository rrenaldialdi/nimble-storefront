import type { Viewport } from 'next';

import './globals.css';

/**
 * Root layout. Owns the document shell and nothing else — language, metadata
 * and chrome belong to `[locale]/layout.tsx`, which knows which locale it is.
 *
 * `lang` is set here to the default and overridden per locale by the nested
 * layout's metadata, so a crawler never sees a document with no language.
 */

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfaf7' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1c22' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
    >
      <body>{children}</body>
    </html>
  );
}
