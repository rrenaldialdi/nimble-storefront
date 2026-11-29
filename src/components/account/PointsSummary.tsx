import type { Points } from '@/lib/account';
import { LOCALE_TAGS, type Locale } from '@/lib/i18n/config';
import { interpolate, type Dictionary } from '@/lib/i18n/dictionaries';
import { redemptionValue } from '@/lib/loyalty/rules';
import { formatMoney } from '@/lib/money';

/**
 * The points balance.
 *
 * The number is shown with what it is worth in rupiah beside it, because a
 * point is an invented unit and "1.240 points" means nothing on its own.
 *
 * When the balance is an upper bound rather than a balance — which it is for
 * any store without a points datastore behind it — the caveat is rendered with
 * the figure instead of being left to a footnote. A provisional number
 * presented as a fact is how a customer ends up at checkout expecting a
 * discount that is not there.
 */
export function PointsSummary({
  points,
  locale,
  dict,
  provisionalNote,
}: {
  points: Points;
  locale: Locale;
  dict: Dictionary;
  provisionalNote: string;
}) {
  const { balance } = points;
  const worth = formatMoney(redemptionValue(balance.available));

  const expiringDate = balance.expiring
    ? new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(balance.expiring.at))
    : null;

  return (
    <section>
      <h2 className="meta">{dict.points.balance}</h2>

      <p className="display measure mt-3 text-[length:var(--text-display)] leading-none font-medium">
        {balance.available.toLocaleString(LOCALE_TAGS[locale])}
        <span className="meta ms-3 align-middle">{dict.points.unit}</span>
      </p>

      <p className="mt-3 text-[length:var(--text-body)] text-[var(--color-ink-soft)]">
        {interpolate(dict.points.worth, { value: worth })}
      </p>

      {!points.complete && (
        <p className="mt-4 max-w-[52ch] border-s-2 border-[var(--color-signal)] ps-3 text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-soft)]">
          {provisionalNote}
        </p>
      )}

      {balance.expiring && expiringDate && (
        <p className="mt-4 max-w-[52ch] text-[length:var(--text-meta)] text-[var(--color-ink)]">
          {interpolate(dict.points.expiring, {
            points: balance.expiring.points.toLocaleString(LOCALE_TAGS[locale]),
            date: expiringDate,
          })}
        </p>
      )}

      <dl className="mt-8 grid max-w-[40rem] grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
        {[
          { label: dict.points.lifetimeEarned, value: balance.lifetimeEarned },
          { label: dict.points.lifetimeRedeemed, value: balance.lifetimeRedeemed },
          { label: dict.points.expired, value: balance.expired },
        ].map((stat) => (
          <div key={stat.label} className="border-t border-[var(--color-rule)] pt-3">
            <dt className="meta">{stat.label}</dt>
            <dd className="measure mt-1.5 text-[length:var(--text-lead)] font-medium">
              {stat.value.toLocaleString(LOCALE_TAGS[locale])}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
