import type { PointsEntry } from '@/lib/loyalty/ledger';
import { LOCALE_TAGS, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * Every movement, newest first.
 *
 * The ledger exists so that a balance is explainable. A customer who asks
 * where their points went gets a row with a date and an order number on it
 * rather than an apology, and so does whoever is answering the WhatsApp.
 */
export function PointsLedger({
  entries,
  locale,
  dict,
}: {
  entries: PointsEntry[];
  locale: Locale;
  dict: Dictionary;
}) {
  if (entries.length === 0) {
    return (
      <p className="border-y border-[var(--color-rule)] py-8 text-[var(--color-ink-soft)]">
        {dict.points.noActivity}
      </p>
    );
  }

  const format = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const label: Record<PointsEntry['kind'], string> = {
    earned: dict.points.earned,
    redeemed: dict.points.redeemed,
    adjusted: dict.points.adjusted,
  };

  const sorted = [...entries].sort(
    (a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt),
  );

  return (
    <table className="w-full max-w-[52rem] border-collapse text-start">
      <caption className="sr-only">{dict.points.ledger}</caption>
      <thead>
        <tr className="border-b border-[var(--color-ink)]">
          <th scope="col" className="meta py-3 text-start">
            {dict.account.orderDate}
          </th>
          <th scope="col" className="meta py-3 text-start">
            {dict.points.entryType}
          </th>
          <th scope="col" className="meta py-3 text-end">
            {dict.points.unit}
          </th>
        </tr>
      </thead>
      <tbody>
        {sorted.map((entry) => {
          const when = Date.parse(entry.occurredAt);
          return (
            <tr key={entry.id} className="border-b border-[var(--color-rule)]">
              <td className="py-4 text-[length:var(--text-meta)] whitespace-nowrap">
                {Number.isFinite(when) ? format.format(new Date(when)) : '—'}
              </td>
              <td className="py-4 text-[length:var(--text-meta)]">
                {label[entry.kind]}
                {entry.orderNumber && (
                  <span className="measure ms-2 text-[var(--color-ink-faint)]">
                    {entry.orderNumber}
                  </span>
                )}
              </td>
              <td className="measure py-4 text-end text-[length:var(--text-row)]">
                {entry.points > 0 ? '+' : ''}
                {entry.points.toLocaleString(LOCALE_TAGS[locale])}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
