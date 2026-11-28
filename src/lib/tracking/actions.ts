'use server';

import { z } from 'zod';

import { getTrackingProvider } from '@/lib/tracking';
import { COURIER_CODES } from '@/lib/tracking/couriers';
import type { Shipment } from '@/lib/tracking/types';

/**
 * Tracking lookup.
 *
 * A public server action taking user input, so it validates strictly. The
 * courier must be one we know, and the tracking number is constrained to the
 * character set couriers actually use — this is what stops the field being
 * used to probe the aggregator's API.
 *
 * NOT YET RATE LIMITED. Tracked in SECURITY.md. This must be fixed before
 * launch: unmetered lookups against a billed API is somebody else's bill.
 */

const lookupSchema = z.object({
  courier: z.enum(COURIER_CODES as unknown as [string, ...string[]]),
  trackingNumber: z
    .string()
    .trim()
    .min(6)
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, 'Unexpected characters in tracking number'),
});

export type TrackingLookupState =
  | { status: 'idle' }
  | { status: 'found'; shipment: Shipment }
  | { status: 'not_found' }
  | { status: 'unavailable' }
  | { status: 'invalid' }
  | { status: 'error' };

export async function lookupShipment(
  _previous: TrackingLookupState,
  formData: FormData,
): Promise<TrackingLookupState> {
  const parsed = lookupSchema.safeParse({
    courier: formData.get('courier'),
    trackingNumber: formData.get('trackingNumber'),
  });

  if (!parsed.success) return { status: 'invalid' };

  const provider = getTrackingProvider();
  if (!provider) return { status: 'unavailable' };

  try {
    const shipment = await provider.track(parsed.data.courier, parsed.data.trackingNumber);
    return shipment ? { status: 'found', shipment } : { status: 'not_found' };
  } catch {
    return { status: 'error' };
  }
}
