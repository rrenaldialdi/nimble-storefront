import { Archivo, Chivo_Mono } from 'next/font/google';

/**
 * The real typography. Rename this file over `fonts.ts` once you are on a
 * machine that can reach fonts.googleapis.com:
 *
 *     mv src/app/fonts.google.ts src/app/fonts.ts
 *
 * Two faces, each with a job.
 *
 * Archivo is the voice: a grotesque with a wide weight and width range and
 * genuine tabular figures, which this design needs everywhere a number appears.
 *
 * Chivo Mono is the measurement voice and nothing else. SKUs, inseams, split
 * times, tracking timestamps. It never sets body copy — monospace worn as a
 * costume for "technical" is exactly the tell this design avoids.
 *
 * Both are self-hosted by next/font at build time, so the CSP in next.config.ts
 * needs no Google Fonts origin and there is no third-party request at runtime.
 */

export const archivo = Archivo({
  subsets: ['latin'],
  variable: '--font-archivo',
  display: 'swap',
  axes: ['wdth'],
});

export const chivoMono = Chivo_Mono({
  subsets: ['latin'],
  variable: '--font-chivo-mono',
  display: 'swap',
  weight: ['400', '500'],
});
