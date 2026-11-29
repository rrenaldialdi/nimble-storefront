import 'server-only';

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';

import { serverEnv } from '@/lib/env';

/**
 * The account session cookie.
 *
 * It holds an OAuth access token, which is a real credential, so it is
 * encrypted rather than signed. A signed cookie proves nobody tampered with it
 * and still shows the token to anyone who opens their own devtools or to
 * anything that gets hold of the cookie jar.
 *
 * AES-256-GCM: the tag authenticates as well as encrypts, so a tampered cookie
 * fails to open rather than decrypting to something plausible.
 */

export const SESSION_COOKIE = 'nimble_account';
const OAUTH_COOKIE = 'nimble_oauth';

/** Shopify access tokens are short-lived; the cookie outlives them and refreshes. */
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
/** The round trip to Shopify and back. Minutes, not days. */
const OAUTH_MAX_AGE = 60 * 10;

const IV_BYTES = 12;
const TAG_BYTES = 16;

export type Session =
  | {
      kind: 'shopify';
      accessToken: string;
      refreshToken: string | null;
      /** Epoch milliseconds. */
      expiresAt: number;
    }
  | {
      /**
       * The showcase session. No store is connected, so there is nothing to
       * authenticate against; this exists so the client can walk the account
       * flow before the store does.
       */
      kind: 'demo';
    };

/** The half-finished OAuth handshake, held between the redirect out and back. */
export interface OAuthState {
  state: string;
  codeVerifier: string;
  /** Where to land afterwards. Validated as a local path before it is used. */
  returnTo: string;
}

function key(): Buffer {
  const secret = serverEnv().SESSION_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET is not set. Account sessions cannot be sealed without it.');
  }
  // The secret is a passphrase, not 32 raw bytes. Hashing gives AES the width
  // it needs without forcing whoever sets the variable to produce exact bytes.
  return createHash('sha256').update(secret).digest();
}

export function seal(payload: unknown): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

export function unseal<T>(value: string | undefined): T | null {
  if (!value) return null;
  try {
    const raw = Buffer.from(value, 'base64url');
    if (raw.length <= IV_BYTES + TAG_BYTES) return null;
    const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, IV_BYTES));
    decipher.setAuthTag(raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const plain = Buffer.concat([
      decipher.update(raw.subarray(IV_BYTES + TAG_BYTES)),
      decipher.final(),
    ]);
    return JSON.parse(plain.toString('utf8')) as T;
  } catch {
    // A rotated secret, a truncated cookie or a tampered one all land here.
    // None of them is worth a 500 on a page the customer can simply sign in to.
    return null;
  }
}

const baseCookie = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

export async function readSession(): Promise<Session | null> {
  const jar = await cookies();
  return unseal<Session>(jar.get(SESSION_COOKIE)?.value);
}

export async function writeSession(session: Session): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, seal(session), { ...baseCookie, maxAge: SESSION_MAX_AGE });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function writeOAuthState(state: OAuthState): Promise<void> {
  const jar = await cookies();
  jar.set(OAUTH_COOKIE, seal(state), { ...baseCookie, maxAge: OAUTH_MAX_AGE });
}

/** Reads the handshake and burns it: a state value is good for exactly one callback. */
export async function takeOAuthState(): Promise<OAuthState | null> {
  const jar = await cookies();
  const value = unseal<OAuthState>(jar.get(OAUTH_COOKIE)?.value);
  jar.delete(OAUTH_COOKIE);
  return value;
}
