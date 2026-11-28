/**
 * NIMBLE monogram.
 *
 * A vector rework of the brand's own mark, drawn from the artwork the client
 * supplied. The marketplace avatars crop it into a circle, which is why an
 * earlier pass of this file had the shape, the colour and the letterform all
 * wrong.
 *
 * What the real mark is:
 *   - A square, not a disc.
 *   - Deep navy, screened with a cyan halftone that is dense and bright along
 *     the top edge and fades out toward the bottom.
 *   - A heavy "n" sitting directly on the ground, with no tile behind it, and
 *     a wave running along its baseline. That wave is the whole idea: the
 *     letter reads as cloth rather than as type.
 *
 * The dot field is real geometry from a pure deterministic function, so it is
 * crisp at any size and renders byte-identically on server and client. No
 * randomness, or React reports a hydration mismatch.
 */

const GRID = 16;
const VIEWBOX = 120;

interface Dot {
  cx: number;
  cy: number;
  r: number;
  o: number;
}

/** Density and brightness both ramp from the top edge downward. */
function buildDotField(): Dot[] {
  const dots: Dot[] = [];
  const step = VIEWBOX / GRID;

  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) {
      const offset = row % 2 === 0 ? 0 : step / 2;
      const cx = col * step + step / 2 + offset;
      const cy = row * step + step / 2;
      if (cx > VIEWBOX) continue;

      // 1 at the top edge, 0 at the bottom.
      const t = 1 - cy / VIEWBOX;
      const r = step * (0.14 + t * 0.3);
      const o = 0.1 + t * t * 0.9;
      if (r <= 0.2) continue;

      dots.push({
        cx: Math.round(cx * 100) / 100,
        cy: Math.round(cy * 100) / 100,
        r: Math.round(r * 100) / 100,
        o: Math.round(o * 1000) / 1000,
      });
    }
  }
  return dots;
}

const DOTS = buildDotField();

export function Monogram({
  className,
  title = 'NIMBLE Running',
}: {
  className?: string;
  /** Pass null beside the wordmark, where the name would otherwise be read twice. */
  title?: string | null;
}) {
  return (
    <svg
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-label={title ?? undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <rect width={VIEWBOX} height={VIEWBOX} fill="var(--color-brand-deep)" />

      <g fill="var(--color-brand-bright)">
        {DOTS.map((dot) => (
          <circle key={`${dot.cx}-${dot.cy}`} cx={dot.cx} cy={dot.cy} r={dot.r} opacity={dot.o} />
        ))}
      </g>

      {/* The "n". Its baseline is a wave rather than a flat edge — that is the
          mark's one idea, and flattening it would make this a generic letter. */}
      <path
        fill="var(--color-brand-mark)"
        d="M35 45
           L49 45
           L49 52
           C53.5 47 59.5 44 66 44
           C76 44 81.5 51 81.5 62
           L81.5 79
           C81.5 85 78 88.5 73.5 87
           C70.5 86 69 83 69 79
           L69 64
           C69 58.5 66 55.5 61 55.5
           C55 55.5 49 59.5 49 66.5
           L49 83
           C49 89 45 92.5 40.5 91
           C37 89.8 35 86.5 35 82
           Z"
      />
    </svg>
  );
}
