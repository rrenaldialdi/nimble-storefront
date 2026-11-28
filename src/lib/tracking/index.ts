import 'server-only';

import { serverEnv } from '@/lib/env';
import type { Shipment, ShipmentStatus, TrackingEvent, TrackingProvider } from './types';

export type { Shipment, ShipmentStatus, TrackingEvent, TrackingProvider } from './types';
export { isTerminal, STATUS_COPY } from './types';

/**
 * Maps an aggregator's status vocabulary onto ours. Every courier words these
 * differently and several only send Indonesian, so matching is substring-based
 * and falls through to 'unknown' rather than guessing.
 */
const STATUS_PATTERNS: [RegExp, ShipmentStatus][] = [
  [/deliver(ed)?|terkirim|diterima|selesai/i, 'delivered'],
  [/out[_ ]?for[_ ]?delivery|sedang diantar|dengan kurir/i, 'out_for_delivery'],
  [/return|retur|dikembalikan/i, 'returned'],
  [/cancel|batal/i, 'cancelled'],
  [/transit|perjalanan|proses|manifest/i, 'in_transit'],
  [/picked|diambil|pickup[_ ]?success/i, 'picked'],
  [/picking|menuju|allocated/i, 'picking_up'],
  [/confirm|konfirmasi/i, 'confirmed'],
  [/pending|menunggu|created/i, 'pending'],
];

export function normalizeStatus(raw: string): ShipmentStatus {
  for (const [pattern, status] of STATUS_PATTERNS) {
    if (pattern.test(raw)) return status;
  }
  return 'unknown';
}

/**
 * Biteship adapter. Chosen as the default because it covers the couriers this
 * brand already ships with on the marketplaces and exposes a single tracking
 * endpoint. Swapping it means writing one more object with this shape.
 */
class BiteshipProvider implements TrackingProvider {
  readonly name = 'biteship';

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string,
  ) {}

  async track(courierCode: string, trackingNumber: string): Promise<Shipment | null> {
    const url = new URL(
      `/v1/trackings/${encodeURIComponent(trackingNumber)}/couriers/${encodeURIComponent(courierCode)}`,
      this.baseUrl,
    );

    const response = await fetch(url, {
      headers: { Authorization: this.apiKey },
      signal: AbortSignal.timeout(8000),
      // Tracking is live data; caching it would show stale positions.
      cache: 'no-store',
    });

    if (response.status === 404) return null;
    if (!response.ok) {
      console.error('[tracking] provider error', { status: response.status });
      throw new Error('Tracking lookup failed.');
    }

    /* eslint-disable @typescript-eslint/no-explicit-any */
    const body = (await response.json()) as any;
    /* eslint-enable @typescript-eslint/no-explicit-any */
    if (!body?.success) return null;

    const events: TrackingEvent[] = (body.history ?? []).map(
      (entry: { status?: string; note?: string; updated_at?: string }) => ({
        status: normalizeStatus(entry.status ?? entry.note ?? ''),
        rawDescription: entry.note ?? entry.status ?? '',
        location: null,
        occurredAt: entry.updated_at ?? new Date().toISOString(),
      }),
    );

    return {
      trackingNumber,
      courierCode,
      courierName: body.courier?.company ?? courierCode.toUpperCase(),
      status: normalizeStatus(body.status ?? ''),
      // Newest first is what a customer scans for.
      events: events.sort(
        (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
      ),
      estimatedDelivery: body.estimated_delivery ?? null,
      externalUrl: body.link ?? null,
    };
  }
}

/**
 * Returns the configured provider, or null when tracking is not yet wired.
 * Callers render a "tracking not available yet" state rather than erroring —
 * the site must be shippable before the courier account exists.
 */
export function getTrackingProvider(): TrackingProvider | null {
  const env = serverEnv();
  if (!env.TRACKING_API_KEY) return null;
  return new BiteshipProvider(
    env.TRACKING_API_KEY,
    env.TRACKING_API_BASE_URL ?? 'https://api.biteship.com',
  );
}
