import type { Customer } from '@/lib/account';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { AccountNav } from './AccountNav';
import { SignOutButton } from './SignOutButton';

/**
 * The frame every signed-in account page shares: who you are, where you can
 * go, and the way out. A layout file would have had to fetch the customer a
 * second time; passing it down costs one round trip for the whole section.
 */
export function AccountShell({
  customer,
  locale,
  dict,
  demo,
  children,
}: {
  customer: Customer;
  locale: Locale;
  dict: Dictionary;
  /** True when the session is the showcase one rather than a real sign-in. */
  demo: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[82rem] px-4 py-16 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
        <h1 className="display text-[length:var(--text-title)] font-medium">
          {customer.displayName || dict.account.title}
        </h1>
        <SignOutButton label={dict.account.signOut} />
      </div>

      {customer.email && (
        <p className="meta mt-1 tracking-normal normal-case">{customer.email}</p>
      )}

      {demo && (
        <p className="mt-6 max-w-[60ch] border-s-2 border-[var(--color-signal)] ps-3 text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-soft)]">
          {dict.account.demoBody}
        </p>
      )}

      <div className="mt-10">
        <AccountNav
          locale={locale}
          items={[
            { href: '/account', label: dict.account.overview },
            { href: '/account/orders', label: dict.account.orders },
            { href: '/account/points', label: dict.points.title },
          ]}
        />
      </div>

      <div className="mt-12">{children}</div>
    </div>
  );
}
