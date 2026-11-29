import { NextResponse, type NextRequest } from 'next/server';

import { canSignIn } from '@/lib/account';
import { authorizationUrl, createPkce, createState, discover } from '@/lib/account/oauth';
import { safeReturnTo } from '@/lib/account/return-to';
import { writeOAuthState } from '@/lib/account/session';

/**
 * Starts the sign-in handshake.
 *
 * The PKCE verifier and the state value are written to an encrypted,
 * short-lived cookie before the redirect. Keeping them server-side is what
 * stops an attacker who can make the customer's browser hit the callback from
 * completing someone else's login.
 */

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get('returnTo'));

  if (!canSignIn()) {
    // No store wired up. The account page explains the demo instead of
    // bouncing the customer to an authorize URL that cannot exist.
    return NextResponse.redirect(new URL('/account?signin=unavailable', request.url));
  }

  try {
    const endpoints = await discover();
    const { verifier, challenge } = createPkce();
    const state = createState();

    await writeOAuthState({ state, codeVerifier: verifier, returnTo });

    return NextResponse.redirect(
      authorizationUrl({ endpoint: endpoints.authorization, state, challenge }),
    );
  } catch (error) {
    console.error('[account] could not start sign-in', error);
    return NextResponse.redirect(new URL('/account?signin=failed', request.url));
  }
}
