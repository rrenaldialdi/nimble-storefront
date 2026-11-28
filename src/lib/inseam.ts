import type { Locale } from '@/lib/i18n/config';

/**
 * How an inseam is worded.
 *
 * "Inseam" is a tailoring term in English. It is standard there and stays, but
 * carrying it untranslated into the Indonesian copy made the one measurement
 * this brand organises itself around the least legible thing on the page.
 *
 * The number is not the problem — NIMBLE names the garments by it and runners
 * say "celana 5 inci" — so the fix is not to replace the figure but to stop
 * the word doing all the work. Every rendering pairs the inches a customer
 * already recognises with centimetres they can picture and a point on the leg
 * they can feel.
 */

/** 1 inch in centimetres, rounded the way a size chart would print it. */
export function inchesToCm(inches: number): number {
  return Math.round(inches * 2.54);
}

/**
 * Where the hem lands.
 *
 * Deliberately a landmark on the body rather than a style name: a shopper can
 * check "mid-thigh" against their own leg, but "race cut" only tells them what
 * the brand calls it. The bands follow the lengths the running market actually
 * sells — 2–3" sits mid-thigh, 5" lands just above the knee, 7" and up covers it.
 */
export function inseamLandmark(inches: number, locale: Locale): string | null {
  const id = locale === 'id';
  if (inches <= 3) return id ? 'setengah paha' : 'mid-thigh';
  if (inches <= 6) return id ? 'atas lutut' : 'above the knee';
  return id ? 'sampai lutut' : 'at the knee';
}

/** The label for the measurement itself. */
export function inseamLabel(locale: Locale): string {
  return locale === 'id' ? 'Panjang kaki' : 'Inseam';
}

/**
 * The full phrase, longest form: `3" · ±8 cm · setengah paha`.
 *
 * `detail: false` drops the landmark for places that are already tight, such
 * as a product card's meta line, but never drops the centimetres — those are
 * the part that makes the inches mean something.
 */
export function describeInseam(
  inches: number | null,
  locale: Locale,
  { detail = true }: { detail?: boolean } = {},
): string | null {
  if (inches === null) return null;

  const parts = [`${inches}"`, `±${inchesToCm(inches)} cm`];
  if (detail) {
    const landmark = inseamLandmark(inches, locale);
    if (landmark) parts.push(landmark);
  }
  return parts.join(' · ');
}
