import type { PointsEntry } from '@/lib/loyalty/ledger';
import type { Customer, CustomerOrder } from './types';

/**
 * The demo account.
 *
 * It exists so the client can walk the whole signed-in flow — orders, points,
 * redemption, addresses — before a Shopify store exists to sign in to. Every
 * figure is internally consistent: the points ledger is derived from these
 * orders at the programme's own rate, so the balance on screen is the balance
 * the real system would compute. A demo whose numbers do not add up teaches
 * the client to distrust the real one.
 *
 * The name and address are obviously fictional. Nothing here is a real
 * customer of the brand, and no real order, name or address from the client's
 * marketplace shops is reproduced.
 */

const idr = (amount: number) => ({ amount, currencyCode: 'IDR' });

export const DEMO_CUSTOMER: Customer = {
  id: 'demo/customer/1',
  displayName: 'Rina Pratama',
  firstName: 'Rina',
  lastName: 'Pratama',
  email: 'rina@contoh.id',
  phone: null,
  createdAt: '2026-02-14T00:00:00.000Z',
  defaultAddress: {
    id: 'demo/address/1',
    name: 'Rina Pratama',
    line1: 'Jl. Kebon Jeruk Raya No. 12',
    line2: 'Blok C',
    city: 'Jakarta Barat',
    province: 'DKI Jakarta',
    postalCode: '11530',
    country: 'Indonesia',
    phone: '+62 812 0000 0000',
    isDefault: true,
  },
  addresses: [],
};

DEMO_CUSTOMER.addresses = [
  DEMO_CUSTOMER.defaultAddress as NonNullable<Customer['defaultAddress']>,
  {
    id: 'demo/address/2',
    name: 'Rina Pratama',
    line1: 'Gedung Sentra Niaga, Lt. 4',
    line2: 'Jl. BSD Raya Utama',
    city: 'Tangerang',
    province: 'Banten',
    postalCode: '15345',
    country: 'Indonesia',
    phone: null,
    isDefault: false,
  },
];

export const DEMO_ORDERS: CustomerOrder[] = [
  {
    id: 'demo/order/1026',
    name: '#1026',
    placedAt: '2026-11-18T03:20:00.000Z',
    paymentStatus: 'paid',
    shippingStatus: 'fulfilled',
    subtotal: idr(548_000),
    shipping: idr(0),
    total: idr(548_000),
    lines: [
      {
        id: 'demo/line/1',
        title: 'Agile 2-in-1 Shorts',
        variantTitle: 'M / Black',
        quantity: 1,
        image: {
          url: '/fixtures/agile-2in1-shorts-black.jpg',
          altText: 'Agile 2-in-1 Shorts in black',
          width: 1000,
          height: 1250,
        },
        total: idr(329_000),
      },
      {
        id: 'demo/line/2',
        title: 'MOVN Socks',
        variantTitle: 'M',
        quantity: 3,
        image: {
          url: '/fixtures/movn-socks.jpg',
          altText: 'MOVN running socks',
          width: 1000,
          height: 1250,
        },
        total: idr(219_000),
      },
    ],
    trackingNumbers: ['JNE0012345678'],
    statusUrl: null,
  },
  {
    id: 'demo/order/1019',
    name: '#1019',
    placedAt: '2026-09-02T08:05:00.000Z',
    paymentStatus: 'paid',
    shippingStatus: 'fulfilled',
    subtotal: idr(385_000),
    shipping: idr(22_000),
    total: idr(407_000),
    lines: [
      {
        id: 'demo/line/3',
        title: 'Agile Longsleeve Tee',
        variantTitle: 'S / White–Grey',
        quantity: 1,
        image: {
          url: '/fixtures/agile-longsleeve-tee-white-grey.jpg',
          altText: 'Agile Longsleeve Tee in white and grey',
          width: 1000,
          height: 1250,
        },
        total: idr(385_000),
      },
    ],
    trackingNumbers: ['JNE0009876543'],
    statusUrl: null,
  },
  {
    id: 'demo/order/1031',
    name: '#1031',
    placedAt: '2026-11-27T11:40:00.000Z',
    paymentStatus: 'pending',
    shippingStatus: 'unfulfilled',
    subtotal: idr(299_000),
    shipping: idr(22_000),
    total: idr(321_000),
    lines: [
      {
        id: 'demo/line/4',
        title: 'Agile 3" Race Shorts',
        variantTitle: 'M / Grey',
        quantity: 1,
        image: {
          url: '/fixtures/agile-3-race-shorts-grey.jpg',
          altText: '3D render of the Agile 3" race short in grey',
          width: 1000,
          height: 1250,
        },
        total: idr(299_000),
      },
    ],
    trackingNumbers: [],
    statusUrl: null,
  },
];

/**
 * The demo ledger.
 *
 * Earned rows are computed from the orders above rather than typed in, so the
 * demo can never drift from the rate the rest of the app uses. Only paid
 * orders earn: points on an unpaid order are points the brand has not been
 * paid for.
 *
 * The 2025 row is handwritten on purpose. It is old enough to be inside the
 * expiry warning window, which is the one state a demo built only from recent
 * orders would never show.
 */
export function demoLedger(pointsEarned: (subtotal: { amount: number; currencyCode: string }) => number): PointsEntry[] {
  const earned: PointsEntry[] = DEMO_ORDERS.filter((order) => order.paymentStatus === 'paid').map(
    (order) => ({
      id: `earn-${order.id}`,
      kind: 'earned' as const,
      points: pointsEarned(order.subtotal),
      occurredAt: order.placedAt,
      orderNumber: order.name,
      note: null,
    }),
  );

  return [
    {
      id: 'earn-demo-0998',
      kind: 'earned',
      points: 410,
      occurredAt: '2025-12-19T04:00:00.000Z',
      orderNumber: '#0998',
      note: null,
    },
    ...earned,
    {
      id: 'redeem-demo-1019',
      kind: 'redeemed',
      points: -500,
      occurredAt: '2026-09-02T08:05:00.000Z',
      orderNumber: '#1019',
      note: null,
    },
  ];
}
