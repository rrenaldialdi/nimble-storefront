/**
 * Typeface loading.
 *
 * ⚠️ THIS IS A BUILD-SAFE FALLBACK, NOT THE FINAL TYPOGRAPHY.
 *
 * The design calls for Archivo (voice) and Chivo Mono (measurement). Both are
 * on Google Fonts and both are correct for this world — Archivo has the real
 * tabular figures the split chart depends on.
 *
 * They are not loaded here because the environment this scaffold was built in
 * blocks fonts.googleapis.com, and `next/font/google` resolves at build time,
 * so it cannot be made conditional. Shipping a system stack as the display face
 * of a branded page is a known failure, not a decision.
 *
 * TO FIX, on any machine with network access (local, CI, Vercel), replace the
 * whole body of this file with `fonts.google.ts` next to it:
 *
 *     mv src/app/fonts.google.ts src/app/fonts.ts
 *
 * Nothing else changes. The CSS variables are identical, so every token in
 * globals.css keeps working.
 */

const FALLBACK_SANS =
  "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const FALLBACK_MONO = "ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, Consolas, monospace";

export const archivo = {
  variable: 'font-fallback-sans',
  style: { fontFamily: FALLBACK_SANS },
};

export const chivoMono = {
  variable: 'font-fallback-mono',
  style: { fontFamily: FALLBACK_MONO },
};
