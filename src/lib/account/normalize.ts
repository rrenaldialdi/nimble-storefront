import { parseMoney } from '@/lib/money';
import type { Image, Money } from '@/lib/shopify/types';
import type {
  Address,
  Customer,
  CustomerOrder,
  OrderLine,
  PaymentStatus,
  ShippingStatus,
} from './types';

/**
 * Customer Account API responses into our shapes.
 *
 * Defensive in the same way as the storefront normaliser, and for a sharper
 * reason: this data belongs to a signed-in customer looking at their own
 * orders. A thrown exception here is a blank page for someone trying to find
 * out where their parcel is.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = any;
/* eslint-enable @typescript-eslint/no-explicit-any */

const ZERO: Money = { amount: 0, currencyCode: 'IDR' };

function money(raw: Raw): Money {
  if (!raw?.amount) return ZERO;
  try {
    return parseMoney(String(raw.amount), raw.currencyCode ?? 'IDR');
  } catch {
    return { ...ZERO, currencyCode: raw.currencyCode ?? 'IDR' };
  }
}

function image(raw: Raw, fallbackAlt: string): Image | null {
  if (!raw?.url) return null;
  return {
    url: raw.url,
    altText: raw.altText?.trim() || fallbackAlt,
    width: Number(raw.width) || 800,
    height: Number(raw.height) || 1000,
  };
}

function fullName(raw: Raw): string | null {
  const name = [raw?.firstName, raw?.lastName].filter(Boolean).join(' ').trim();
  return name.length > 0 ? name : null;
}

export function normalizeAddress(raw: Raw, defaultId: string | null): Address | null {
  if (!raw?.id) return null;
  return {
    id: String(raw.id),
    name: fullName(raw),
    line1: raw.address1 ?? '',
    line2: raw.address2 ?? null,
    city: raw.city ?? '',
    // Shopify returns subdivision and country as codes here, not names.
    province: raw.zoneCode ?? null,
    postalCode: raw.zip ?? null,
    country: raw.territoryCode ?? 'ID',
    phone: raw.phoneNumber ?? null,
    isDefault: defaultId !== null && String(raw.id) === defaultId,
  };
}

export function normalizeCustomer(raw: Raw): Customer | null {
  if (!raw?.id) return null;

  const defaultId = raw.defaultAddress?.id ? String(raw.defaultAddress.id) : null;
  const nodes: Raw[] = Array.isArray(raw.addresses?.nodes) ? raw.addresses.nodes : [];
  const addresses = nodes
    .map((node) => normalizeAddress(node, defaultId))
    .filter((address): address is Address => address !== null);

  return {
    id: String(raw.id),
    displayName: raw.displayName ?? fullName(raw) ?? '',
    firstName: raw.firstName ?? null,
    lastName: raw.lastName ?? null,
    email: raw.emailAddress?.emailAddress ?? null,
    // Restricted to approved apps; null here is the normal case, not a bug.
    phone: raw.phoneNumber?.phoneNumber ?? null,
    createdAt: raw.creationDate ?? null,
    defaultAddress: normalizeAddress(raw.defaultAddress, defaultId),
    addresses,
  };
}

const PAYMENT: Record<string, PaymentStatus> = {
  PENDING: 'pending',
  AUTHORIZED: 'pending',
  PARTIALLY_PAID: 'pending',
  PAID: 'paid',
  PARTIALLY_REFUNDED: 'refunded',
  REFUNDED: 'refunded',
  VOIDED: 'refunded',
  EXPIRED: 'pending',
};

const SHIPPING: Record<string, ShippingStatus> = {
  UNFULFILLED: 'unfulfilled',
  PARTIALLY_FULFILLED: 'partial',
  FULFILLED: 'fulfilled',
  SUCCESS: 'fulfilled',
  SCHEDULED: 'unfulfilled',
  ON_HOLD: 'unfulfilled',
  IN_PROGRESS: 'partial',
  OPEN: 'unfulfilled',
  PENDING_FULFILLMENT: 'unfulfilled',
  RESTOCKED: 'cancelled',
  CANCELLED: 'cancelled',
};

function line(raw: Raw): OrderLine | null {
  if (!raw?.id) return null;
  const title = raw.title ?? '';
  return {
    id: String(raw.id),
    title,
    variantTitle: raw.variantTitle?.trim() || null,
    quantity: Number(raw.quantity) || 0,
    image: image(raw.image, title),
    total: money(raw.totalPrice),
  };
}

export function normalizeOrder(raw: Raw): CustomerOrder | null {
  if (!raw?.id) return null;

  const fulfillments: Raw[] = Array.isArray(raw.fulfillments?.nodes) ? raw.fulfillments.nodes : [];
  const trackingNumbers = Array.from(
    new Set(
      fulfillments
        .flatMap((f: Raw) => (Array.isArray(f?.trackingInformation) ? f.trackingInformation : []))
        .map((t: Raw) => t?.number)
        .filter((n: unknown): n is string => typeof n === 'string' && n.trim().length > 0),
    ),
  );

  const lineNodes: Raw[] = Array.isArray(raw.lineItems?.nodes) ? raw.lineItems.nodes : [];

  return {
    id: String(raw.id),
    name: raw.name ?? '',
    placedAt: raw.processedAt ?? new Date(0).toISOString(),
    // An unknown enum value must not read as "paid" or "shipped". Both fall
    // back to the state that promises the customer the least.
    paymentStatus: PAYMENT[String(raw.financialStatus ?? '').toUpperCase()] ?? 'pending',
    shippingStatus: SHIPPING[String(raw.fulfillmentStatus ?? '').toUpperCase()] ?? 'unfulfilled',
    subtotal: money(raw.subtotal),
    shipping: raw.totalShipping ? money(raw.totalShipping) : null,
    total: money(raw.totalPrice),
    lines: lineNodes.map(line).filter((l): l is OrderLine => l !== null),
    trackingNumbers,
    statusUrl: typeof raw.statusPageUrl === 'string' ? raw.statusPageUrl : null,
  };
}
