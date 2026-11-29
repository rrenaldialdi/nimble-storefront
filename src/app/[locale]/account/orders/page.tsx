import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { AccountShell } from '@/components/account/AccountShell';
import { OrderCard } from '@/components/account/OrderCard';
import { getCustomer, listOrders } from '@/lib/account';
import { readSession } from '@/lib/account/session';
import { isLocale, localePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

/**
 * Full order history.
 *
 * Signed out redirects to the account page rather than rendering an empty
 * list, so there is one screen that explains signing in instead of two.
 */

export const dynamic = 'force-dynamic';

export const metadata = { robots: { index: false, follow: false } };

export default async function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const customer = await getCustomer();
  if (!customer) redirect(localePath(locale, '/account'));

  const [orders, session] = await Promise.all([listOrders(50), readSession()]);

  return (
    <AccountShell
      customer={customer}
      locale={locale}
      dict={dict}
      demo={session?.kind === 'demo'}
    >
      <section className="max-w-[52rem]">
        <h2 className="display border-t border-[var(--color-ink)] pt-3 pb-2 text-[length:var(--text-lead)] font-medium">
          {dict.account.orders}
        </h2>

        {orders.length === 0 ? (
          <p className="border-t border-[var(--color-rule)] py-10 text-[var(--color-ink-soft)]">
            {dict.account.noOrders}{' '}
            <Link
              href={localePath(locale, '/shop')}
              className="underline decoration-[var(--color-signal-deep)] decoration-2 underline-offset-4"
            >
              {dict.account.noOrdersCta}
            </Link>
          </p>
        ) : (
          orders.map((order) => (
            <OrderCard key={order.id} order={order} locale={locale} dict={dict} />
          ))
        )}
      </section>
    </AccountShell>
  );
}
