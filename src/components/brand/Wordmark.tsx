import { cn } from '@/lib/utils/cn';

/**
 * NIMBLE wordmark.
 *
 * Set in the page's own display face rather than drawn as outlines, so it
 * stays selectable, searchable and translatable, and so a brand-wide type
 * change does not orphan the logo. The tracking and optical sizing are the
 * brand decisions; see DESIGN.md.
 *
 * `lockup` pairs it with the monogram for the header; `display` is the hero
 * treatment where the word carries the whole viewport.
 */
export function Wordmark({
  size = 'lockup',
  className,
}: {
  size?: 'lockup' | 'display';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-block leading-[0.82] font-bold',
        size === 'display'
          ? 'text-[length:var(--text-display)] tracking-[-0.055em]'
          : 'text-[length:var(--text-lead)] tracking-[-0.04em]',
        className,
      )}
    >
      NIMBLE
    </span>
  );
}
