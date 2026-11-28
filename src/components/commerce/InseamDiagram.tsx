import { inchesToCm, inseamLandmark } from '@/lib/inseam';
import type { Locale } from '@/lib/i18n/config';

/**
 * What an inseam is, drawn.
 *
 * "Inseam" is a tailoring word, and the Indonesian copy was carrying it
 * untranslated. The wording fix helps; a picture settles it. One leg, the
 * garment on it, and the measured line running from the crotch to the hem —
 * which is the whole definition, and the part people get wrong by assuming it
 * is measured from the waist.
 *
 * Drawn rather than photographed so it inherits the page's colours in both
 * schemes and stays crisp at any size.
 */
export function InseamDiagram({ inches, locale }: { inches: number; locale: Locale }) {
  const id = locale === 'id';
  // The hem slides down the leg with the length, so a 3" and a 5" do not get
  // the same picture with a different number stuck on it.
  const hemY = 112 + Math.min(Math.max(inches, 2), 8) * 9;
  const landmark = inseamLandmark(inches, locale);

  return (
    <figure className="mt-5 flex flex-wrap items-center gap-5">
      <svg
        viewBox="0 0 120 230"
        className="h-[11.5rem] w-auto shrink-0"
        role="img"
        aria-label={
          id
            ? `Diagram: panjang kaki diukur dari selangkangan ke ujung celana, ${inches} inci`
            : `Diagram: the inseam is measured from the crotch to the hem, ${inches} inches`
        }
      >
        {/* The leg. */}
        <path
          d="M34 8 L86 8 L84 60 L78 104 L74 206 L56 206 L52 120 L44 206 L28 206 L30 104 L32 60 Z"
          fill="var(--color-paper-sunk)"
          stroke="var(--color-rule-strong)"
          strokeWidth="1.5"
        />
        {/* The garment, hem at the measured length. */}
        <path
          d={`M32 14 L88 14 L86 72 L${80} ${hemY} L58 ${hemY} L57 108 L55 ${hemY} L34 ${hemY} L30 72 Z`}
          fill="var(--color-ink)"
          opacity="0.86"
        />
        {/* Crotch mark. */}
        <circle cx="57" cy="104" r="2.6" fill="var(--color-signal)" />

        {/* The measured line. This is the thing being defined. */}
        <g stroke="var(--color-signal)" strokeWidth="1.5" fill="none">
          <line x1="99" y1="104" x2="99" y2={hemY} />
          <line x1="94" y1="104" x2="104" y2="104" />
          <line x1="94" y1={hemY} x2="104" y2={hemY} />
          <line x1="57" y1="104" x2="99" y2="104" strokeDasharray="3 3" opacity="0.55" />
          <line x1="57" y1={hemY} x2="99" y2={hemY} strokeDasharray="3 3" opacity="0.55" />
        </g>
      </svg>

      <figcaption className="max-w-[26ch]">
        <p className="measure text-[length:var(--text-lead)] font-medium tracking-[-0.02em]">
          {inches}&quot; · ±{inchesToCm(inches)} cm
        </p>
        <p className="mt-2 text-[length:var(--text-meta)] leading-relaxed text-[var(--color-ink-soft)]">
          {id
            ? `Diukur dari selangkangan ke ujung celana, bukan dari pinggang${
                landmark ? `. Panjang ini jatuh di ${landmark}` : ''
              }.`
            : `Measured from the crotch to the hem, not from the waist${
                landmark ? `. This length lands ${landmark}` : ''
              }.`}
        </p>
      </figcaption>
    </figure>
  );
}
