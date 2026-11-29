import 'server-only';

import { AccountAuthError, discover, refresh } from './oauth';
import { writeSession, type Session } from './session';

/**
 * Customer Account API transport.
 *
 * Two things here that the Storefront client does not have to deal with.
 *
 * The token expires. Rather than letting a customer hit a 401 on their own
 * order history, an expired session is refreshed before the request and the
 * refreshed one is written back to the cookie.
 *
 * The Authorization header takes the bare token. Shopify's own examples send
 * `Authorization: <token>` with no `Bearer` prefix, and adding one produces a
 * 401 that looks exactly like an expired session.
 */

const REQUEST_TIMEOUT_MS = 10_000;

export class AccountApiError extends Error {
  readonly status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'AccountApiError';
    this.status = status;
  }
}

/** Refreshes if the token is spent. Returns null when the session cannot be saved. */
async function usableToken(session: Session): Promise<string | null> {
  if (session.kind !== 'shopify') return null;
  if (session.expiresAt > Date.now()) return session.accessToken;

  if (!session.refreshToken) return null;

  try {
    const tokens = await refresh(session.refreshToken);
    await writeSession({
      kind: 'shopify',
      accessToken: tokens.accessToken,
      // Shopify may or may not rotate the refresh token; keep the old one if not.
      refreshToken: tokens.refreshToken ?? session.refreshToken,
      expiresAt: tokens.expiresAt,
    });
    return tokens.accessToken;
  } catch (error) {
    console.error(
      '[account] token refresh failed',
      error instanceof AccountAuthError ? error.code : error,
    );
    return null;
  }
}

export async function customerFetch<TData>(options: {
  session: Session;
  query: string;
  variables?: Record<string, unknown>;
}): Promise<TData | null> {
  const token = await usableToken(options.session);
  if (!token) return null;

  const { graphql } = await discover();

  const response = await fetch(graphql, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token,
    },
    body: JSON.stringify({ query: options.query, variables: options.variables ?? {} }),
    // A customer's own data is never cached: two people on one device must not
    // see each other's orders, and Next's data cache does not know the difference.
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (response.status === 401 || response.status === 403) {
    // The session is dead rather than broken. The caller signs the customer out.
    return null;
  }

  if (!response.ok) {
    throw new AccountApiError(`Customer Account API returned ${response.status}.`, response.status);
  }

  const body = (await response.json()) as {
    data?: TData;
    errors?: { message: string; extensions?: { code?: string } }[];
  };

  if (body.errors?.length) {
    // Partial data with errors is normal here: `phoneNumber` returns null plus
    // an error for any app without the restricted scope. Log and keep going.
    console.warn('[account] GraphQL errors', {
      codes: body.errors.map((e) => e.extensions?.code ?? 'unknown'),
    });
  }

  return body.data ?? null;
}
