/**
 * Which garments the showcase models, in order.
 *
 * Kept beside the geometry and exported separately so the server page can load
 * the products without pulling the three.js bundle into a Server Component.
 * The order here IS the order of `GARMENTS` in `garments.ts`; the canvas
 * indexes into that array by position.
 */
export const SHOWCASE_HANDLES = [
  'agile-3-race-shorts-black',
  'thrive-half-tight-blue',
  'agile-longsleeve-tee-black-grey',
] as const;
