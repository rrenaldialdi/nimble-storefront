/**
 * Supported couriers.
 *
 * In its own module, not in `actions.ts`, because every export of a
 * `'use server'` file must be an async function — Next turns anything else into
 * a server reference, and a reference does not have `.map`.
 */

export const COURIERS = [
  { code: 'jne', name: 'JNE' },
  { code: 'jnt', name: 'J&T Express' },
  { code: 'sicepat', name: 'SiCepat' },
  { code: 'anteraja', name: 'AnterAja' },
  { code: 'ninja', name: 'Ninja Xpress' },
  { code: 'pos', name: 'POS Indonesia' },
  { code: 'tiki', name: 'TIKI' },
  { code: 'sap', name: 'SAP Express' },
  { code: 'lion', name: 'Lion Parcel' },
] as const;

export const COURIER_CODES = COURIERS.map((courier) => courier.code);

export type CourierCode = (typeof COURIERS)[number]['code'];
