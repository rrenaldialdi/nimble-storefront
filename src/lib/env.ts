import { z } from 'zod';

/**
 * Environment contract.
 *
 * Two rules decide where a variable goes:
 *
 *  1. Anything prefixed NEXT_PUBLIC_ is compiled into the browser bundle and is
 *     readable by anyone. Only values that are safe in public belong there.
 *  2. Everything else stays server-only. It must never be imported from a file
 *     that a Client Component can reach. See docs/SECURITY.md.
 *
 * The Shopify Storefront API token is a deliberate exception to rule 1: it is
 * designed to be public and is scoped to read-only storefront data. The Admin
 * API token is the opposite and must never leave the server.
 */

const optionalUrl = z
  .url()
  .optional()
  .or(z.literal('').transform(() => undefined));

const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  /** myshopify.com domain, e.g. nimble-running.myshopify.com. Absent = fixture mode. */
  SHOPIFY_STORE_DOMAIN: z
    .string()
    .regex(
      /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/,
      'Expected a bare myshopify.com domain with no protocol or trailing slash',
    )
    .optional(),

  /** Public Storefront API token. Read-only, safe to expose, still kept in env. */
  SHOPIFY_STOREFRONT_TOKEN: z.string().min(1).optional(),

  /** Shopify Storefront API version, pinned so a platform change never surprises us. */
  SHOPIFY_API_VERSION: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Expected a version like 2026-10')
    .default('2026-10'),

  /**
   * Customer Accounts.
   *
   * The client ID identifies this storefront to Shopify's hosted, passwordless
   * login. It is not a secret — it travels in the authorization URL — but it
   * lives here rather than in NEXT_PUBLIC_* because nothing in the browser
   * needs it: the whole handshake happens in route handlers.
   *
   * The secret is optional. With it this is a confidential client and the
   * token request is authenticated with Basic; without it, PKCE alone carries
   * the handshake, which is the supported public-client flow.
   */
  SHOPIFY_CUSTOMER_CLIENT_ID: z.string().min(1).optional(),
  SHOPIFY_CUSTOMER_CLIENT_SECRET: z.string().min(1).optional(),
  SHOPIFY_CUSTOMER_API_VERSION: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Expected a version like 2026-10')
    .default('2026-10'),

  /**
   * Encrypts the account session cookie, which carries a live OAuth token.
   * Rotating it signs everyone out, which is the correct behaviour for a
   * secret that may have leaked.
   */
  SESSION_SECRET: z.string().min(32).optional(),

  /**
   * Admin API token. Write scope, and the only credential here that can change
   * the store, so it never leaves the server and never reaches a Server Action
   * argument. Needed only to mint the single-use discount codes that points
   * redemption issues; the storefront reads nothing with it.
   */
  SHOPIFY_ADMIN_TOKEN: z.string().min(1).optional(),
  SHOPIFY_ADMIN_API_VERSION: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Expected a version like 2026-10')
    .default('2026-10'),

  /** Shared secret used to verify inbound Shopify webhook signatures. */
  SHOPIFY_WEBHOOK_SECRET: z.string().min(16).optional(),

  /** Shared secret used to verify inbound Desty webhook signatures. */
  DESTY_WEBHOOK_SECRET: z.string().min(16).optional(),

  /** Courier tracking provider key (Biteship or equivalent). Server-only. */
  TRACKING_API_KEY: z.string().min(1).optional(),
  TRACKING_API_BASE_URL: optionalUrl,

  /** Token that protects the on-demand revalidation endpoint. */
  REVALIDATE_TOKEN: z.string().min(16).optional(),
});

const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default('http://localhost:3000'),
  NEXT_PUBLIC_STORE_NAME: z.string().default('NIMBLE Running'),
});

export type ServerEnv = z.infer<typeof serverSchema>;
export type ClientEnv = z.infer<typeof clientSchema>;

function format(error: z.ZodError): string {
  return error.issues.map((i) => `  ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n');
}

function parseServerEnv(): ServerEnv {
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid server environment:\n${format(parsed.error)}`);
  }
  return parsed.data;
}

function parseClientEnv(): ClientEnv {
  // Next.js inlines NEXT_PUBLIC_* at build time only when referenced statically,
  // so these are spelled out rather than read from a dynamic key.
  const parsed = clientSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_STORE_NAME: process.env.NEXT_PUBLIC_STORE_NAME,
  });
  if (!parsed.success) {
    throw new Error(`Invalid public environment:\n${format(parsed.error)}`);
  }
  return parsed.data;
}

export const clientEnv = parseClientEnv();

let cachedServerEnv: ServerEnv | undefined;

/**
 * Server-only accessor. Throws if called from the browser so a bad import is a
 * loud failure in development rather than a silent secret leak in production.
 */
export function serverEnv(): ServerEnv {
  if (typeof window !== 'undefined') {
    throw new Error('serverEnv() was called in the browser. Move this read to a Server Component.');
  }
  cachedServerEnv ??= parseServerEnv();
  return cachedServerEnv;
}

/**
 * True when a real Shopify store is configured. False means the app serves
 * fixture data, which is how it runs before the client's store exists.
 */
export function hasLiveStore(): boolean {
  const env = serverEnv();
  return Boolean(env.SHOPIFY_STORE_DOMAIN && env.SHOPIFY_STOREFRONT_TOKEN);
}

/**
 * True when the store can be written to. Points redemption mints a discount
 * code, which is a write, so without this the cart falls back to simulating it.
 */
export function hasAdminAccess(): boolean {
  const env = serverEnv();
  return Boolean(env.SHOPIFY_STORE_DOMAIN && env.SHOPIFY_ADMIN_TOKEN);
}
