import Link from 'next/link';
import { notFound } from 'next/navigation';

import { AccountShell } from '@/components/account/AccountShell';
import { OrderCard } from '@/components/account/OrderCard';
import { PointsSummary } from '@/components/account/PointsSummary';
import { SignedOut } from '@/components/account/SignedOut';
import { canSignIn, getCustomer, getPoints, listOrders } from '@/lib/account';
import { readSession } from '@/lib/account/session';
import { isLocale, localePath } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

/**
 * Account overview.
 *
 * Points first, then the two most recent orders, then addresses. That order is
 * deliberate: points are the only thing on this page the customer cannot see
 * anywhere else, and orders are also in their email.
 *
 * Nothing on this route is cached or statically rendered — it reads a session
 * cookie, so Next treats it as dynamic, and two customers sharing a device
 * must never share a cached page.
 */

export const dynamic = 'force-dynamic';

export const metadata = { robots: { index: false, follow: false } };

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const customer = await getCustomer();

  if (!customer) {
    const query = await searchParams;
    return (
      <SignedOut
        locale={locale}
        dict={dict}
        canSignIn={canSignIn()}
        failed={query.signin === 'failed'}
      />
    );
  }

  const session = await readSession();
  const [points, orders] = await Promise.all([getPoints(), listOrders(2)]);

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
      <div className="grid gap-16 lg:grid-cols-[1fr_22rem] lg:gap-20">
        <div className="space-y-16">
          {points && (
            <PointsSummary
              points={points}
              locale={locale}
              dict={dict}
              provisionalNote={provisional}
            />
          )}

          <section>
            <div className="flex items-baseline justify-between gap-4 border-t border-[var(--color-ink)] pt-3 pb-2">
              <h2 className="display text-[length:var(--text-lead)] font-medium">
                {dict.account.orders}
              </h2>
              {orders.length > 0 && (
                <Link
                  href={localePath(locale, '/account/orders')}
                  className="meta hover:text-[var(--color-ink)]"
                >
                  {dict.account.allOrders} →
                </Link>
              )}
            </div>

            {orders.length === 0 ? (
              <p className="border-t border-[var(--color-rule)] py-8 text-[var(--color-ink-soft)]">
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
        </div>

        <aside className="space-y-10">
          <section>
            <h2 className="meta border-t border-[var(--color-ink)] pt-3">
              {dict.account.addresses}
            </h2>

            {customer.addresses.length === 0 ? (
              <p className="mt-4 text-[length:var(--text-meta)] text-[var(--color-ink-soft)]">
                {dict.account.noAddresses}
              </p>
            ) : (
              <ul className="mt-5 space-y-6">
                {customer.addresses.map((address) => (
                  <li key={address.id} className="border-t border-[var(--color-rule)] pt-4">
                    {address.isDefault && (
                      <p className="meta mb-1.5">{dict.account.defaultAddress}</p>
                    )}
                    <p className="text-[length:var(--text-meta)] leading-relaxed">
                      {[
                        address.name,
                        address.line1,
                        address.line2,
                        [address.city, address.province].filter(Boolean).join(', '),
                        address.postalCode,
                      ]
                        .filter(Boolean)
                        .map((part) => (
                          <span key={part} className="block">
                            {part}
                          </span>
                        ))}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-6 text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-faint)]">
              {dict.account.manageInShopify}
            </p>
          </section>

          <section>
            <h2 className="meta border-t border-[var(--color-ink)] pt-3">
              {dict.account.profile}
            </h2>
            <dl className="mt-4 space-y-3 text-[length:var(--text-meta)]">
              {customer.createdAt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--color-ink-soft)]">{dict.account.memberSince}</dt>
                  <dd className="measure">
                    {new Date(customer.createdAt).getFullYear()}
                  </dd>
                </div>
              )}
              {customer.email && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--color-ink-soft)]">{dict.account.email}</dt>
                  <dd className="truncate">{customer.email}</dd>
                </div>
              )}
              {customer.phone && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--color-ink-soft)]">{dict.account.phone}</dt>
                  <dd className="measure">{customer.phone}</dd>
                </div>
              )}
            </dl>
          </section>
        </aside>
      </div>
    </AccountShell>
  );
}
