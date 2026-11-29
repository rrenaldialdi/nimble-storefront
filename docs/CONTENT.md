# Editable content

Banners, the promo strip and the journal are **Shopify metaobjects**. Nimble
edits them in the same admin where they already edit products: no second login,
no second subscription, and no developer in the loop for a promo.

This file is the handover. Each section below is one metaobject definition to
create under **Settings → Custom data → Metaobjects** in Shopify admin. The
field keys matter — the storefront reads them by name, and a key typed
differently is a field the site will not see.

Until a store is connected, everything here is served from
`src/lib/content/fixtures.ts`, so the site renders the same with or without it.

---

## Scheduling, which every type shares

Three of these types carry `starts_at` and `ends_at`. Both are optional:

- Neither set: live as soon as it is published.
- `starts_at` only: appears on that date, stays.
- `ends_at` only: disappears on that date.
- Both: a window.

This is what payday, Black Friday and double-date promos are for. A promo with
an end date takes itself down at midnight; a promo without one stays up until
somebody remembers it. A date the site cannot read is ignored rather than
obeyed, so a typo never hides content permanently.

---

## 1. `announcement` — the strip above the header

One line across the top of every page. Only one shows at a time; when two are
scheduled at once, the one that started most recently wins, which is what
scheduling a second promo on top of a running one usually means.

| Field key   | Type             | Required | Notes                                                           |
| ----------- | ---------------- | -------- | --------------------------------------------------------------- |
| `message`   | Single line text | Yes      | Keep it short — it is one line on a phone too.                   |
| `link`      | Single line text | No       | A path like `/shop?collection=sale`. Leave empty for plain text. |
| `starts_at` | Date and time    | No       |                                                                   |
| `ends_at`   | Date and time    | No       |                                                                   |

An entry with no `message` is skipped.

## 2. `banner` — campaign blocks on the homepage

| Field key    | Type             | Required | Notes                                                               |
| ------------ | ---------------- | -------- | ------------------------------------------------------------------- |
| `heading`    | Single line text | Yes      | A few words. It is set in the display cut at title size.             |
| `body`       | Multi line text  | No       | One or two sentences.                                                |
| `image`      | File (image)     | No       | Portrait or landscape both work; it is cropped to fill.              |
| `link`       | Single line text | No       | A path. Without one the banner is not clickable and shows no button. |
| `cta_label`  | Single line text | No       | The button text. Needs `link` to appear.                             |
| `placement`  | Single line text | No       | `home-primary`, `home-secondary` or `shop`. Defaults to secondary.   |
| `sort_order` | Integer          | No       | Lower sorts first. Defaults to 100.                                  |
| `starts_at`  | Date and time    | No       |                                                                       |
| `ends_at`    | Date and time    | No       |                                                                       |

`home-primary` is the wide block with the image beside the text. Secondary
banners run two-up below it. An unrecognised `placement` falls back to
secondary rather than disappearing — a banner that was published and cannot be
found is a support message.

An entry with no `heading` is skipped.

## 3. `editorial` — the journal

Lookbook entries and articles. This is where a photoshoot lands.

| Field key      | Type             | Required | Notes                                      |
| -------------- | ---------------- | -------- | ------------------------------------------ |
| `title`        | Single line text | Yes      |                                            |
| `excerpt`      | Multi line text  | No       | One or two sentences.                      |
| `image`        | File (image)     | No       |                                            |
| `link`         | Single line text | No       | A path, or a full URL for somewhere else.  |
| `published_at` | Date and time    | No       | Sorts the list. Entries without one go last. |
| `starts_at`    | Date and time    | No       |                                            |
| `ends_at`      | Date and time    | No       |                                            |

Only the three most recent appear on the homepage.

---

## Two languages

The site is Indonesian and English. Metaobject fields are translated with
Shopify's own **Translate & Adapt** app, not by creating a second entry per
language — the storefront asks for content in the visitor's language through
`@inContext(language:)` and Shopify serves the translation.

Without a translation, Shopify returns the original text. An untranslated
banner therefore shows its Indonesian copy on the English page. That is a
visible gap rather than a broken page, which is the right failure, but it is
still a gap.

## Publishing and caching

Content is cached for an hour, and the Shopify webhook clears it by tag the
moment a metaobject is saved, so a published promo appears without waiting.

## If a type does not exist yet

Querying a metaobject type Shopify does not have makes the API reject the
request. The storefront treats that as "no content": the section does not
render, the rest of the page is unaffected, and the reason is logged
server-side. So these can be created one at a time, in any order.

## What is still hard-coded

The homepage statement, the fabric and care blocks, the footer and the product
copy all still live in the code. They move to metaobjects the same way if the
client wants them editable; none of them changes often enough to have earned it
yet.
