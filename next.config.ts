import type { NextConfig } from 'next';

/**
 * Security headers.
 *
 * The CSP is written strict-first: anything that needs widening should be
 * widened here deliberately, with a comment saying who needs it. Each directive
 * below names its reason, because an unexplained `*` is how CSPs decay.
 *
 * Known shape of this app: images come from Shopify's CDN, checkout is a
 * top-level navigation to Shopify (not an iframe), and there are no third-party
 * scripts yet. Adding analytics means editing `script-src` and `connect-src`,
 * not disabling the policy.
 */

const CSP_DIRECTIVES: Record<string, string[]> = {
  'default-src': ["'self'"],
  // 'unsafe-inline' is required for Next's inlined bootstrap script. Replacing it
  // with a nonce requires middleware; see docs/SECURITY.md for the upgrade path.
  'script-src': ["'self'", "'unsafe-inline'"],
  // Tailwind injects a style element at runtime in dev; inline styles are also
  // used by next/image for intrinsic sizing.
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:', 'https://cdn.shopify.com'],
  'font-src': ["'self'", 'data:'],
  // Storefront API calls happen server-side, so the browser needs nothing extra yet.
  'connect-src': ["'self'"],
  // No embedding of third-party frames; checkout is a navigation, not an iframe.
  'frame-src': ["'none'"],
  // Nobody may embed us — clickjacking protection, and the modern form of X-Frame-Options.
  'frame-ancestors': ["'none'"],
  'form-action': ["'self'", 'https://*.myshopify.com', 'https://shop.app'],
  'base-uri': ["'self'"],
  'object-src': ["'none'"],
  'upgrade-insecure-requests': [],
};

function contentSecurityPolicy(): string {
  return Object.entries(CSP_DIRECTIVES)
    .map(([directive, values]) => (values.length ? `${directive} ${values.join(' ')}` : directive))
    .join('; ');
}

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
  // Belt and braces alongside frame-ancestors, for older browsers.
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  // Deny hardware the storefront has no use for.
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  images: {
    // Explicit allowlist: an open remote-image config is an SSRF and
    // bandwidth-theft vector, since the optimiser fetches whatever it is given.
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.shopify.com', pathname: '/**' }],
    formats: ['image/avif', 'image/webp'],
  },

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },

  async redirects() {
    // Taxonomy aliases live in lib/taxonomy.ts; these keep old marketplace-era
    // links alive so nothing a customer bookmarked 404s.
    return [
      { source: '/products', destination: '/shop', permanent: true },
      { source: '/collections/:handle', destination: '/shop/:handle', permanent: true },
    ];
  },
};

export default nextConfig;
