import { NextResponse, type NextRequest } from 'next/server';

import { hasLiveStore } from '@/lib/env';
import { safeReturnTo } from '@/lib/account/return-to';
import { writeSession } from '@/lib/account/session';

/**
 * Enters the showcase account.
 *
 * Refused outright once a real store is configured. A demo session is an
 * unauthenticated way into a signed-in area; it is acceptable only on a
 * deployment that has no real customers to confuse it with, and "acceptable
 * only under a condition" is worth enforcing in code rather than remembering.
 */

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (hasLiveStore()) {
    return NextResponse.json({ error: 'not_available' }, { status: 404 });
  }

  const form = await request.formData().catch(() => null);
  const returnTo = safeReturnTo(
    typeof form?.get('returnTo') === 'string' ? (form.get('returnTo') as string) : null,
  );

  await writeSession({ kind: 'demo' });
  return NextResponse.redirect(new URL(returnTo, request.url), { status: 303 });
}
