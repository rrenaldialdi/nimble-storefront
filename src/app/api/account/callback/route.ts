import { NextResponse, type NextRequest } from 'next/server';

import { exchangeCode } from '@/lib/account/oauth';
import { safeReturnTo } from '@/lib/account/return-to';
import { takeOAuthState, writeSession } from '@/lib/account/session';

/**
 * Finishes the sign-in handshake.
 *
 * Three ways in which this refuses rather than trusts: a missing code, a
 * missing handshake cookie, and a state value that does not match the one we
 * issued. All three land the customer back on the account page with a message
 * instead of a stack trace, because every one of them is also what a bounced
 * login looks like to someone who simply closed the Shopify tab.
 */

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const failed = new URL('/account?signin=failed', request.url);

  const code = params.get('code');
  const state = params.get('state');
  const handshake = await takeOAuthState();

  if (!code || !state || !handshake) return NextResponse.redirect(failed);
  if (state !== handshake.state) {
    console.warn('[account] OAuth state mismatch on callback');
    return NextResponse.redirect(failed);
  }

  try {
    const tokens = await exchangeCode(code, handshake.codeVerifier);
    await writeSession({
      kind: 'shopify',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
    });
    return NextResponse.redirect(new URL(safeReturnTo(handshake.returnTo), request.url));
  } catch (error) {
    console.error('[account] token exchange failed', error);
    return NextResponse.redirect(failed);
  }
}
