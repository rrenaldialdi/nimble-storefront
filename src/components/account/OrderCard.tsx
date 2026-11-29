import Image from 'next/image';
import Link from 'next/link';

import type { CustomerOrder } from '@/lib/account';
import { localePath, LOCALE_TAGS, type Locale } from '@/lib/i18n/config';
import { interpolate, type Dictionary } from '@/lib/i18n/dictionaries';
import { formatMoney } from '@/lib/money';

/**
 * One order in the customer's history.
 *
 * Both statuses are shown, because they answer different questions and a
 * single "status" line has to pick one. "Paid" does not tell someone where
 * their parcel is, and "Shipped" does not settle a payment they are not sure
 * went through.
 */

function formatDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function Status({ label, tone }: { label: string; tone: 'quiet' | 'waiting' | 'done' }) {
  const dot =
    tone === 'done'
      ? 'bg-[var(--color-positive)]'
      : tone === 'waiting'
        ? 'bg-[var(--color-signal)]'
        : 'bg-[var(--color-rule-strong)]';

  return (
    <span className="meta inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className={`inline-block h-1.5 w-1.5 ${dot}`} />
      {label}
    </span>
  );
}

export function OrderCard({
  order,
  locale,
  dict,
}: {
  order: CustomerOrder;
  locale: Locale;
  dict: Dictionary;
}) {
  const count = order.lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <article className="border-t border-[var(--color-rule)] py-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 className="measure text-[length:var(--text-row)] font-medium">
          {dict.account.orderNumber} {order.name}
        </h3>
        <p className="measure text-[length:var(--text-row)]">{formatMoney(order.total)}</p>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <time className="meta" dateTime={order.placedAt}>
          {formatDate(order.placedAt, locale)}
        </time>
        <Status
          label={dict.orderStatus[order.paymentStatus]}
          tone={order.paymentStatus === 'paid' ? 'done' : 'waiting'}
        />
        <Status
          label={dict.orderStatus[order.shippingStatus]}
          tone={
            order.shippingStatus === 'fulfilled'
              ? 'done'
              : order.shippingStatus === 'cancelled'
                ? 'quiet'
                : 'waiting'
          }
        />
        <span className="meta">
          {interpolate(dict.account.orderItems, { count, s: count === 1 ? '' : 's' })}
        </span>
      </div>

      {order.lines.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-3">
          {order.lines.map((line) => (
            <li key={line.id} className="flex items-center gap-3">
              {line.image && (
                <div className="relative h-16 w-[3.2rem] shrink-0 overflow-hidden bg-[var(--color-paper-sunk)]">
                  <Image
                    src={line.image.url}
                    alt={line.image.altText}
                    fill
                    sizes="52px"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="pe-4">
                <p className="text-[length:var(--text-meta)] leading-tight">{line.title}</p>
                <p className="meta mt-0.5 normal-case">
                  {[line.variantTitle, line.quantity > 1 ? `×${line.quantity}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {order.trackingNumbers.length > 0 && (
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1">
          {order.trackingNumbers.map((number) => (
            <Link
              key={number}
              href={localePath(locale, `/track?courier=jne&number=${encodeURIComponent(number)}`)}
              className="meta border-b border-[var(--color-rule-strong)] pb-0.5 hover:text-[var(--color-ink)]"
            >
              {dict.account.trackOrder} · <span className="measure">{number}</span>
            </Link>
          ))}
        </p>
      )}
    </article>
  );
}
