import type { Image, Money } from '@/lib/shopify/types';

/**
 * Customer account domain types.
 *
 * As with products, these are not Shopify's shapes. The Customer Account API
 * nests a customer's email inside `emailAddress { emailAddress }` and returns
 * two different status enums per order; none of that belongs in a component.
 */

export interface Address {
  id: string;
  /** The recipient as written on the label, which is not always the account holder. */
  name: string | null;
  line1: string;
  line2: string | null;
  city: string;
  /** Provinsi. Null when the country has no subdivision for the address. */
  province: string | null;
  postalCode: string | null;
  country: string;
  phone: string | null;
  isDefault: boolean;
}

export interface Customer {
  id: string;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  /**
   * Null far more often than it looks. Shopify restricts the phone field to
   * approved apps and returns null with an error for everyone else, so the UI
   * has to treat a missing number as normal rather than as a broken account.
   */
  phone: string | null;
  createdAt: string | null;
  defaultAddress: Address | null;
  addresses: Address[];
}

/** Whether the money has arrived. */
export type PaymentStatus = 'pending' | 'paid' | 'refunded';
/** Whether the parcel has left. */
export type ShippingStatus = 'unfulfilled' | 'partial' | 'fulfilled' | 'cancelled';

export interface OrderLine {
  id: string;
  title: string;
  /** e.g. 'M / Black'. Null on a single-variant product. */
  variantTitle: string | null;
  quantity: number;
  image: Image | null;
  total: Money;
}

export interface CustomerOrder {
  id: string;
  /** What the customer sees on their receipt, e.g. '#1024'. */
  name: string;
  placedAt: string;
  paymentStatus: PaymentStatus;
  shippingStatus: ShippingStatus;
  subtotal: Money;
  shipping: Money | null;
  total: Money;
  lines: OrderLine[];
  /** Courier numbers, for the tracking page. Usually one; a split shipment has more. */
  trackingNumbers: string[];
  /** Shopify's own hosted status page. Opaque — we only ever link to it. */
  statusUrl: string | null;
}
