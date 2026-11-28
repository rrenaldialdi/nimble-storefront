import type { Metadata, Viewport } from 'next';

import { clientEnv } from '@/lib/env';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: `${clientEnv.NEXT_PUBLIC_STORE_NAME} — Running apparel`,
    template: `%s — ${clientEnv.NEXT_PUBLIC_STORE_NAME}`,
  },
  description: 'Running apparel made in Indonesia.',
  robots: {
    // The storefront is not public yet. Flip this on at launch; shipping a
    // staging build to Google is a mistake that takes weeks to undo.
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#111318' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:bg-[var(--color-ink)] focus:px-4 focus:py-2 focus:text-[var(--color-surface)]"
        >
          Lewati ke konten
        </a>
        {children}
      </body>
    </html>
  );
}
