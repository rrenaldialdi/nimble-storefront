# Design system — Pace Band

The world is a printed paper split chart: the wristband a runner wears with
their kilometre splits on it. Near-white stock, blue-black ink, hairline rules
at one weight, numbered rows, tabular figures. A brand that names garments by
inseam gets a site where measurement is the subject.

What it refuses: the activewear default of a full-bleed hero above a grid of
identical product cards, and its predictable opposite, the stark monochrome
luxury-running editorial.

Tokens live in `src/app/globals.css`. Change them there, not in components.

## Colour

| Token                 | Role                                                             |
| --------------------- | ---------------------------------------------------------------- |
| `--color-paper`       | Ground. Barely warm white — paper stock, deliberately not cream. |
| `--color-paper-sunk`  | Recessed surfaces, image wells                                   |
| `--color-ink`         | Body text, primary buttons                                       |
| `--color-ink-soft`    | Secondary text. Tinted from the ink hue, never flat grey.        |
| `--color-ink-faint`   | Disabled, timestamps                                             |
| `--color-rule`        | The hairline                                                     |
| `--color-rule-strong` | Input and control borders                                        |
| `--color-signal`      | Fluoro marker                                                    |
| `--color-on-signal`   | Text on a signal fill                                            |

Strategy is restrained: neutrals plus one signal, with the signal used
structurally the way a pace band uses it — a row marker, a rule, a fill behind
ink. Not scattered as accents.

**Three rules that are not negotiable.**

1. `--color-signal` is a fill and a rule. **Never text on paper.** It fails
   contrast at every size. Text on a signal fill uses `--color-on-signal`.
2. **One hairline weight.** `--color-rule` at 1px. Multiple rule weights is what
   turns this world into the broadsheet-editorial cliché it is not.
3. **Tabular figures on every number.** The `.num` class is applied to `th`,
   `td`, `time` and `output` by default. Prices and timers must not shimmy as
   digits change.

Dark mode is a real second rendition, not an inversion. It ships at both
`prefers-color-scheme` and `[data-theme]`.

## Type

Archivo for voice, Chivo Mono for measurement.

**Archivo** is a grotesque with a genuine tabular figure set, which this design
leans on everywhere.

**Chivo Mono** sets SKUs, inseams, prices, split times and tracking timestamps —
things that are measured. It never sets body copy. Monospace worn as a costume
for "technical" is the exact tell this design avoids; here it carries data,
which is the one case that earns it.

⚠️ `src/app/fonts.ts` currently loads a **system fallback**, not Archivo. The
environment this was built in blocks fonts.googleapis.com and `next/font/google`
resolves at build time. Fix with `mv src/app/fonts.google.ts src/app/fonts.ts`
on any machine with network access. Nothing else changes.

| Token            | Use                                      |
| ---------------- | ---------------------------------------- |
| `--text-display` | Homepage statement. Tops out at 4.25rem. |
| `--text-title`   | Page and product titles                  |
| `--text-lead`    | Standfirst                               |
| `--text-body`    | Body                                     |
| `--text-row`     | Split chart rows                         |
| `--text-meta`    | The `.meta` label style                  |

Display type stays well under the 6rem ceiling on purpose. This world is set in
rows and rules, not in giant type.

Utility classes: `.meta` (uppercase mono label), `.measure` (mono measurement),
`.num` (tabular figures).

## Components

**Split chart** (`SplitChart.tsx`) is the signature and the homepage's primary
navigation. One numbered row per garment carrying name, inseam, use and price.
Hovering brings the photograph in beside the row. No JavaScript — the reveal is
CSS, so the first viewport is HTML.

A card grid asks a runner to compare photographs. This asks them to compare
numbers, which is how someone who already wants a 3-inch split short shops.

**Row marker** (`.row-marker`) is the signal doing its job: a 3px fluoro bar
that grows in on hover and focus. The one piece of orchestrated motion.

**Buttons** are square. No radius anywhere in this system — printed rules do not
have rounded corners.

**Sold-out sizes** are shown, disabled and struck through, never hidden. Hiding
loses the information that the brand makes that size at all.

## Motion

One authored moment: the row marker. Exponential ease-out
(`cubic-bezier(0.16, 1, 0.3, 1)`) at 220ms, from an already-visible default.

No entrance animations, no scroll reveals, no per-section fades. A catalogue
that makes a runner wait for content to appear is a catalogue they leave.

`prefers-reduced-motion` is honoured globally.

## Accessibility

- Contrast meets 4.5:1 for body text and 3:1 for large text in both renditions.
- Focus is a 2px ink outline at 2px offset. Visible on every interactive element.
- The cart drawer is a real dialog: Escape closes, focus moves in and returns,
  background scroll is locked.
- Sold-out sizes carry a screen-reader-only reason beyond the strikethrough.
- Status changes (low stock, tracking results) sit in `aria-live` regions.
- Browser surfaces are themed — selection, focus ring, scrollbar. Defaults are
  the cheapest tell that a page was assembled rather than designed.

## Verified

Captured and inspected at 360px, 390px and 1440px, in both colour schemes.
No horizontal overflow, no broken images, no console errors, one `h1` per page.

## Not built yet

The scroll-driven product sequence for the homepage. It needs frames: one
garment on a turntable, 36–60 shots, consistent light, flat background. It is
deliberately not stubbed — a placeholder animation would be worse than its
absence.
