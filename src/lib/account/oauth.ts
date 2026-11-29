import 'server-only';

import { createHash, randomBytes } from 'node:crypto';

import { clientEnv, serverEnv } from '@/lib/env';

/**
 * OAuth against Shopify's customer accounts.
 *
 * Legacy customer accounts — the ones with an email and a password a storefront
 * could post itself — are deprecated. The replacement is an OAuth handshake
 * against a Shopify-hosted, passwordless login, which means this app never
 * sees a customer's credentials at all. That is a better security posture than
 * the old flow and it is also not optional any more.
 *
 * Endpoints come from OpenID discovery rather than from a URL template with a
 * shop ID pasted into it. Shopify serves a vanity customer-accounts domain for
 * some stores, and the discovery document is the only thing that knows.
 */

const DISCOVERY_CACHE_SECONDS = 86_400;
const REQUEST_TIMEOUT_MS = 10_000;

export interface Endpoints {
  authorization: string;
  token: string;
  logout: string;
  graphql: string;
}

export const SCOPES = 'openid email customer-account-api:full';

export class AccountAuthError extends Error {
  readonly code: 'not_configured' | 'discovery' | 'token' | 'state';
  constructor(code: AccountAuthError['code'], message: string) {
    super(message);
    this.name = 'AccountAuthError';
    this.code = code;
  }
}

function config() {
  const env = serverEnv();
  if (!env.SHOPIFY_STORE_DOMAIN || !env.SHOPIFY_CUSTOMER_CLIENT_ID) {
    throw new AccountAuthError(
      'not_configured',
      'Customer accounts need SHOPIFY_STORE_DOMAIN and SHOPIFY_CUSTOMER_CLIENT_ID.',
    );
  }
  return {
    domain: env.SHOPIFY_STORE_DOMAIN,
    clientId: env.SHOPIFY_CUSTOMER_CLIENT_ID,
    clientSecret: env.SHOPIFY_CUSTOMER_CLIENT_SECRET,
    apiVersion: env.SHOPIFY_CUSTOMER_API_VERSION,
  };
}

/** True when the app is wired for real sign-in. False means demo-only. */
export function hasCustomerAccounts(): boolean {
  const env = serverEnv();
  return Boolean(
    env.SHOPIFY_STORE_DOMAIN && env.SHOPIFY_CUSTOMER_CLIENT_ID && env.SESSION_SECRET,
  );
}

export async function discover(): Promise<Endpoints> {
  const { domain, apiVersion } = config();

  const [openid, customerApi] = await Promise.all([
    fetch(`https://${domain}/.well-known/openid-configuration`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: DISCOVERY_CACHE_SECONDS, tags: ['customer-account-discovery'] },
    }),
    fetch(`https://${domain}/.well-known/customer-account-api`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: DISCOVERY_CACHE_SECONDS, tags: ['customer-account-discovery'] },
    }),
  ]);

  if (!openid.ok || !customerApi.ok) {
    throw new AccountAuthError(
      'discovery',
      `Customer account discovery failed (${openid.status}/${customerApi.status}).`,
    );
  }

  const oidc = (await openid.json()) as {
    authorization_endpoint?: string;
    token_endpoint?: string;
    end_session_endpoint?: string;
  };
  const api = (await customerApi.json()) as { graphql_api?: string };

  if (!oidc.authorization_endpoint || !oidc.token_endpoint || !api.graphql_api) {
    throw new AccountAuthError('discovery', 'Discovery document is missing required endpoints.');
  }

  return {
    authorization: oidc.authorization_endpoint,
    token: oidc.token_endpoint,
    logout: oidc.end_session_endpoint ?? `https://${domain}/authentication/logout`,
    // Discovery returns the API at whatever version it considers latest. The
    // version is pinned here instead, so a Shopify release cannot change this
    // app's response shapes between one deploy and the next.
    graphql: api.graphql_api.replace(/\/customer\/api\/[^/]+\/graphql$/, `/customer/api/${apiVersion}/graphql`),
  };
}

export function redirectUri(): string {
  return new URL('/api/account/callback', clientEnv.NEXT_PUBLIC_SITE_URL).toString();
}

const base64url = (input: Buffer) => input.toString('base64url');

/** PKCE. Required for a public client, and harmless for a confidential one. */
export function createPkce(): { verifier: string; challenge: string } {
  const verifier = base64url(randomBytes(32));
  return {
    verifier,
    challenge: base64url(createHash('sha256').update(verifier).digest()),
  };
}

export function createState(): string {
  return base64url(randomBytes(16));
}

export function authorizationUrl(options: {
  endpoint: string;
  state: string;
  challenge: string;
}): string {
  const { clientId } = config();
  const url = new URL(options.endpoint);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', redirectUri());
  url.searchParams.set('scope', SCOPES);
  url.searchParams.set('state', options.state);
  url.searchParams.set('code_challenge', options.challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export interface TokenSet {
  accessToken: string;
  refreshToken: string | null;
  /** Epoch milliseconds. */
  expiresAt: number;
}

async function postToken(body: URLSearchParams): Promise<TokenSet> {
  const { clientSecret } = config();
  const { token } = await discover();

  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
  };
  // A confidential client authenticates with Basic rather than PKCE alone.
  if (clientSecret) {
    headers.Authorization = `Basic ${Buffer.from(`${config().clientId}:${clientSecret}`).toString('base64')}`;
  }

  const response = await fetch(token, {
    method: 'POST',
    headers,
    body,
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    // The body can echo the code and the client id. Status only.
    throw new AccountAuthError('token', `Token endpoint returned ${response.status}.`);
  }

  const data = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!data.access_token) {
    throw new AccountAuthError('token', 'Token endpoint returned no access token.');
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    // 60s of slack, so a request started just before expiry does not land just after.
    expiresAt: Date.now() + Math.max(0, (data.expires_in ?? 3600) - 60) * 1000,
  };
}

export function exchangeCode(code: string, verifier: string): Promise<TokenSet> {
  return postToken(
    new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: config().clientId,
      redirect_uri: redirectUri(),
      code,
      code_verifier: verifier,
    }),
  );
}

export function refresh(refreshToken: string): Promise<TokenSet> {
  return postToken(
    new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: config().clientId,
      refresh_token: refreshToken,
    }),
  );
}

export async function logoutUrl(): Promise<string> {
  const { logout } = await discover();
  const url = new URL(logout);
  url.searchParams.set('post_logout_redirect_uri', clientEnv.NEXT_PUBLIC_SITE_URL);
  return url.toString();
}
