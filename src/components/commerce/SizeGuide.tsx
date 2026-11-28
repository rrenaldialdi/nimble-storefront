import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { SizeChart } from '@/lib/shopify/types';
import { InseamDiagram } from './InseamDiagram';

/**
 * Size guide.
 *
 * A measurement table, which is the one place a split-chart design was always
 * going to be literal. It uses the page's own row grammar rather than a modal:
 * the single biggest cause of apparel returns is buying the wrong size, and a
 * chart hidden behind a dialog gets opened by a fraction of the people who
 * needed it.
 *
 * `<details>` so it works with JavaScript off and is keyboard operable for free.
 *
 * Opens with the inseam diagram rather than the table. The table answers "which
 * size", but the question that comes first on a brand that names its garments
 * by inseam is "measured from where" — and that one has a one-picture answer.
 */
export function SizeGuide({
  chart,
  dict,
  locale,
  inseamInches,
}: {
  chart: SizeChart;
  dict: Dictionary;
  locale: Locale;
  inseamInches: number | null;
}) {
  return (
    <details className="mt-6 border-t border-[var(--color-rule)]">
      <summary className="meta cursor-pointer list-none py-3 hover:text-[var(--color-ink)] [&::-webkit-details-marker]:hidden">
        {dict.product.sizeGuide} ↓
      </summary>

      {inseamInches !== null && <InseamDiagram inches={inseamInches} locale={locale} />}

      <div className="mt-5 overflow-x-auto pb-4">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            {dict.product.sizeGuide} — {chart.unit}
          </caption>
          <thead>
            <tr className="border-b border-[var(--color-rule)]">
              <th scope="col" className="meta py-2 pe-4 font-normal">
                Size
              </th>
              {chart.columns.map((column) => (
                <th key={column} scope="col" className="meta py-2 pe-4 text-end font-normal">
                  {column} ({chart.unit})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((row) => (
              <tr key={row.size} className="border-b border-[var(--color-rule)]">
                <th
                  scope="row"
                  className="measure py-2.5 pe-4 text-[length:var(--text-meta)] font-medium"
                >
                  {row.size}
                </th>
                {chart.columns.map((column) => (
                  <td
                    key={column}
                    className="measure py-2.5 pe-4 text-end text-[length:var(--text-meta)]"
                  >
                    {row.measurements[column] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {chart.tolerance && (
          <p className="meta mt-3 tracking-normal normal-case">
            {locale === 'id'
              ? `Toleransi produksi ${chart.tolerance}.`
              : `Production tolerance ${chart.tolerance}.`}
          </p>
        )}
      </div>
    </details>
  );
}
