# Design system — The Studio

The world is a product studio: a white seamless, one garment lit on it, and the
measurements annotated beside it the way a tech pack annotates a drawing. The
page is quiet so the garment is the only thing in frame carrying colour.

The ground is pure white and the ink is a warm near-black, not a blue-black —
read off the reference the client chose (dumaofficial.com). Two decisions carry
most of the "clean": the ground is untinted, so nothing competes with the
product, and **nothing is rounded**. Every button, field and tile has a zero
radius.

This replaced the earlier *Pace Band* direction — a printed split chart in
blue-black on warm paper, with a shader hero. Pace Band was coherent on its own
terms, but it produced a page with a dark hero, a dark configurator and a light
catalogue, and the brand's cyan competing with the product for attention. It
read as three pages stapled together. The typographic grammar it established —
hairline rules at one weight, numbered rows, tabular figures, a monospace
measurement voice — is kept; the staging around it is not.

What it still refuses: the activewear default of a full-bleed hero above a grid
of identical product cards.

## The three rules

1. **One ground.** No section inverts. A page that alternates dark and light
   bands is a page assembled from parts.
2. **One saturated colour, and it belongs to the garment.** `--color-signal` is
   an accent for a rule or a state, never a surface.
3. **Nothing on the page may claim a measurement the brand has not published.**
   The stage annotates fabric, composition, inseam and tolerance only where the
   listing states them, and shows fewer annotations otherwise.

## The stage

One 3D subject, centred, with the specification floating beside it at fixed
positions so the annotations hold still while the garment turns. The wordmark
is set light and large and held to one side: the name of the place, not a
headline competing for the middle of the frame.

Garments are built in `src/components/stage/garments.ts` as lofted
cross-sections, and lit in `garment-material.ts` as a softbox studio — wrapped
key, gradient environment, grazing sheen, micro-fuzz, filmic output. Details
are read off the brand's own product video: the race split, the gathered
waistband, the panelled longsleeve. Captioned as a render, never as a
photograph.

## Typography

One family: **Inter**, self-hosted and subset, with Inter Display for headings.
136KB for five cuts, no third-party request.

The site previously set most of its text — labels, prices, specs, navigation,
captions — in a monospace. That is a technical costume, and it was most of why
the page read busier than the reference it is measured against. Figures still
align in columns; that comes from `tabular-nums`, a font feature, not a second
typeface. Monospace survives nowhere.

Three things are banned outright, each because it was here and each because it
cost more than it gave:

- **No eyebrow or kicker above a heading.** "Fitting Room — 01/03" sat in the
  position the eye reads first and was a label about the page, not about the
  garment.
- **No section numbering unless the sequence carries information.** Three
  garments side by side are a choice, not an order. Care steps are a sequence
  and keep their numbers.
- **No shadows.** A drop shadow on a white ground is the only soft edge on the
  page and reads as a different material. Panels get a hairline.

## Navigation

Four destinations: Shop, New, Restock, Sale. Shop is one menu holding every
audience and group; the edits sit beside it because shoppers arrive asking for
them by name. Track Order is a post-purchase utility and lives on the right
with the language switch and the cart.

Menus browse, chips refine. The Shop menu stops at the group; category-level
filtering lives on the shop page, so the menu never becomes forty links.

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

## Logo

A vector rework of the brand's own mark, not a new identity. The marketplace
original is a 96px raster that falls apart on a retina screen.

`Monogram.tsx` draws the dark disc, a halftone dot screen, and the geometric
"n" in its light tile. The dot field is real geometry generated by a pure
deterministic function, so it is crisp at any size and renders byte-identically
on server and client. The density ramps diagonally, as the original does.

The mark inherits colour from CSS, so one component covers paper, ink and dark
mode instead of three files. The favicon is rendered from this same component,
which means it can never drift from the header.

`Wordmark.tsx` sets NIMBLE in the page's display face rather than as outlines,
so it stays selectable and searchable and a type change does not orphan it.

The halftone is a gift: the brand was already speaking the printed-dot language
this design system is built on. The logo and the page are the same material.

## The cloth hero

A full-screen fragment shader. No geometry, no 3D library — folds come from
domain-warped fractal noise, which drapes more convincingly than a low-poly
mesh and costs a few kilobytes instead of the ~150KB a 3D library would add to
the first page a customer loads.

Lighting is textile lighting, which took a second pass to get right. The first
attempt read as liquid metal: normals too sharp, specular too tight, folds too
high-frequency. What fixed it:

- Folds stretched along the vertical. Hanging fabric drapes with the grain
  rather than rippling evenly in all directions.
- Normals flattened hard (`z = 4.2`). Textile is a soft surface.
- Half-Lambert shading, so the shadow side scatters light instead of going
  black the way a hard surface does.
- A broad, low sheen rather than a highlight, plus a weave modulation that is
  felt rather than seen.

It degrades on purpose: no WebGL2 falls back to the monogram's halftone
enlarged, `prefers-reduced-motion` draws one frame and never loops, and the
loop stops when the hero scrolls out of view or the tab is hidden. Resolution
is capped at 1.5x device pixel ratio, which is indistinguishable on an image
this soft and costs a third of the fragments.

The hero keeps one dark palette in both colour schemes. It is a stated block,
the way a brand's hero photograph is, not a themed surface.

## Homepage structure

Following the long-scroll product story the client referenced, adapted to this
world, with the catalogue reachable from the top of the page and again from its
middle:

1. Hero — cloth, wordmark, one line of positioning, two routes onward
2. Statement — one sentence at reading size, with a phrase made a link
3. Marquee band — the loudest device on the page, used exactly twice
4. **Product index** — the split chart, the full catalogue without leaving home
5. Fabric and cut — four real figures from the brand's own listings
6. Care — numbered steps in the brand's own words
7. Proof — aggregate ratings and followers, sourced and dated

No invented testimonials. The brand has real reviews on its marketplaces; using
them needs the client's say-so and should not put customer usernames on a new
site without it. The aggregate figures are published shop data and are safe.

## Not built yet

The scroll-driven product sequence. It needs frames: one garment on a
turntable, 36–60 shots, consistent light, flat background. Deliberately not
stubbed — a placeholder animation would be worse than its absence. The cloth
hero covers the same ground until those exist.
