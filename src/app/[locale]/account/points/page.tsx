import { notFound, redirect } from 'next/navigation';

import { AccountShell } from '@/components/account/AccountShell';
import { PointsLedger } from '@/components/account/PointsLedger';
import { PointsRules } from '@/components/account/PointsRules';
import { PointsSummary } from '@/components/account/PointsSummary';
import { getCustomer, getPoints } from '@/lib/account';
import { readSession } from '@/lib/account/session';
import { isLocale, localePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

/**
 * Points: the balance, the rules that produced it, and every movement.
 *
 * All three on one page on purpose. A balance with no rules beside it invites
 * a support message, and rules with no ledger beside them invite a dispute.
 */

export const dynamic = 'force-dynamic';

export const metadata = { robots: { index: false, follow: false } };

export default async function PointsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const customer = await getCustomer();
  if (!customer) redirect(localePath(locale, '/account'));

  const [points, session] = await Promise.all([getPoints(), readSession()]);

  const provisional =
    locale === 'id'
      ? 'Angka ini dihitung dari riwayat pesanan, dan belum memotong poin yang sudah pernah ditukar — Shopify tidak menyimpan catatan poin. Lihat docs/LOYALTY.md.'
      : 'This figure is derived from order history and does not subtract points already spent — Shopify keeps no points ledger. See docs/LOYALTY.md.';

  return (
    <AccountShell
      customer={customer}
      locale={locale}
      dict={dict}
      demo={session?.kind === 'demo'}
    >
      <div className="grid gap-16 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <div className="space-y-16">
          {points && (
            <PointsSummary
              points={points}
              locale={locale}
              dict={dict}
              provisionalNote={provisional}
            />
          )}
          <PointsRules dict={dict} />
        </div>

        <section>
          <h2 className="display border-t border-[var(--color-ink)] pt-3 pb-6 text-[length:var(--text-lead)] font-medium">
            {dict.points.ledger}
          </h2>
          <PointsLedger entries={points?.entries ?? []} locale={locale} dict={dict} />
        </section>
      </div>
    </AccountShell>
  );
}
