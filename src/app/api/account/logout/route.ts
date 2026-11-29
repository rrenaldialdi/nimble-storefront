import { NextResponse, type NextRequest } from 'next/server';

import { logoutUrl } from '@/lib/account/oauth';
import { clearSession, readSession } from '@/lib/account/session';

/**
 * Signs out.
 *
 * POST only. A GET would let any image tag on any page sign the customer out,
 * which is a nuisance rather than a breach but is trivially avoided.
 *
 * The local cookie is cleared first and unconditionally. If Shopify's own
 * logout cannot be reached, the customer is still signed out here, which is
 * the half that this app is responsible for.
 */

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const session = await readSession();
  await clearSession();

  const home = new URL('/', request.url);
  if (session?.kind !== 'shopify') return NextResponse.redirect(home, { status: 303 });

  try {
    return NextResponse.redirect(await logoutUrl(), { status: 303 });
  } catch {
    return NextResponse.redirect(home, { status: 303 });
  }
}
