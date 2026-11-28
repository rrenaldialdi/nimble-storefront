import { cn } from '@/lib/utils/cn';

/**
 * Repeated-word band.
 *
 * One continuous strip of the same phrase. It is the page's loudest device and
 * is used exactly twice, at the two points where the reader should be told
 * where to go next.
 *
 * The animation is CSS and pauses under `prefers-reduced-motion` via the
 * global rule, at which point it reads as a static typographic band rather
 * than breaking.
 */
export function Marquee({
  text,
  className,
  repeat = 8,
}: {
  text: string;
  className?: string;
  repeat?: number;
}) {
  const items = Array.from({ length: repeat }, (_, i) => i);

  return (
    <div
      className={cn(
        'relative flex overflow-hidden border-y border-[var(--color-rule)] py-4 select-none',
        className,
      )}
      aria-hidden="true"
    >
      <div className="flex shrink-0 animate-[marquee_28s_linear_infinite] items-center gap-10 pe-10">
        {items.map((i) => (
          <span
            key={i}
            className="text-[length:var(--text-title)] font-bold tracking-[var(--tracking-display)] whitespace-nowrap"
          >
            {text}
          </span>
        ))}
      </div>
      {/* A second copy so the loop has no gap at the seam. */}
      <div className="flex shrink-0 animate-[marquee_28s_linear_infinite] items-center gap-10 pe-10">
        {items.map((i) => (
          <span
            key={i}
            className="text-[length:var(--text-title)] font-bold tracking-[var(--tracking-display)] whitespace-nowrap"
          >
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
