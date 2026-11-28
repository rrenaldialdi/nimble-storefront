/**
 * Shipment tracking.
 *
 * Indonesian couriers (JNE, J&T, SiCepat, Anteraja, Ninja, SAP) are not part of
 * Shopify's native carrier list, so tracking comes from an aggregator. The
 * provider is behind this interface because that choice is the most likely one
 * to change — aggregators here differ on price, courier coverage and uptime.
 */

export type ShipmentStatus =
  | 'pending'
  | 'confirmed'
  | 'picking_up'
  | 'picked'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'returned'
  | 'cancelled'
  | 'unknown';

export interface TrackingEvent {
  status: ShipmentStatus;
  /** Courier's own wording, shown verbatim under the normalised status. */
  rawDescription: string;
  location: string | null;
  occurredAt: string;
}

export interface Shipment {
  trackingNumber: string;
  courierCode: string;
  courierName: string;
  status: ShipmentStatus;
  events: TrackingEvent[];
  estimatedDelivery: string | null;
  /** The courier's own tracking page, for when a customer wants the source. */
  externalUrl: string | null;
}

export interface TrackingProvider {
  readonly name: string;
  track(courierCode: string, trackingNumber: string): Promise<Shipment | null>;
}

/**
 * Customer-facing status copy. Deliberately plain Indonesian — a status a
 * customer cannot parse generates a WhatsApp message, which costs more than
 * the shipping did.
 */
export const STATUS_COPY: Record<ShipmentStatus, { id: string; en: string }> = {
  pending: { id: 'Menunggu diproses', en: 'Awaiting processing' },
  confirmed: { id: 'Pesanan dikonfirmasi', en: 'Order confirmed' },
  picking_up: { id: 'Kurir menuju gudang', en: 'Courier on the way to pick up' },
  picked: { id: 'Sudah diambil kurir', en: 'Picked up by courier' },
  in_transit: { id: 'Dalam perjalanan', en: 'In transit' },
  out_for_delivery: { id: 'Sedang diantar ke alamat kamu', en: 'Out for delivery' },
  delivered: { id: 'Sudah diterima', en: 'Delivered' },
  returned: { id: 'Dikembalikan ke pengirim', en: 'Returned to sender' },
  cancelled: { id: 'Dibatalkan', en: 'Cancelled' },
  unknown: { id: 'Status belum tersedia', en: 'Status not available yet' },
};

/** Statuses after which no further events are expected. */
export function isTerminal(status: ShipmentStatus): boolean {
  return status === 'delivered' || status === 'returned' || status === 'cancelled';
}
