import type { Dictionary } from '@/lib/i18n/dictionaries';
import { DEFAULT_RULES, effectiveRate } from '@/lib/loyalty/rules';
import { interpolate } from '@/lib/i18n/dictionaries';

/**
 * The programme, stated.
 *
 * Every figure is interpolated from `DEFAULT_RULES` rather than written into
 * the copy, so a change to the programme cannot leave a stale promise on the
 * page. The draft notice is here because these numbers are a starting
 * position and have not been signed off — see docs/LOYALTY.md.
 */
export function PointsRules({ dict }: { dict: Dictionary }) {
  const rules = DEFAULT_RULES;

  const lines = [
    dict.points.ruleEarn,
    dict.points.ruleRedeem,
    interpolate(dict.points.ruleMinimum, {
      min: rules.minimumRedeem.toLocaleString('id-ID'),
      step: rules.redeemStep.toLocaleString('id-ID'),
    }),
    interpolate(dict.points.ruleCap, { percent: Math.round(rules.maxShareOfSubtotal * 100) }),
    interpolate(dict.points.ruleExpiry, { months: rules.expiryMonths }),
  ];

  return (
    <section>
      <h2 className="display border-t border-[var(--color-ink)] pt-3 pb-6 text-[length:var(--text-lead)] font-medium">
        {dict.points.howItWorks}
      </h2>

      <ol className="max-w-[56ch]">
        {lines.map((line, index) => (
          <li
            key={line}
            className="grid grid-cols-[2.5rem_1fr] items-baseline gap-3 border-b border-[var(--color-rule)] py-4"
          >
            <span className="meta num">{String(index + 1).padStart(2, '0')}</span>
            <span className="text-[length:var(--text-body)]">{line}</span>
          </li>
        ))}
      </ol>

      <p className="mt-5 max-w-[56ch] text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-faint)]">
        {interpolate(dict.points.ruleDraft, {
          percent: Math.round(effectiveRate(rules) * 1000) / 10,
        })}
      </p>
    </section>
  );
}
