import { CART_PREAMBLE } from './queries';

/**
 * Cart mutations.
 *
 * Every one returns the full cart so the client never has to re-query to stay
 * in sync, and every one surfaces `userErrors` — Shopify reports a sold-out
 * variant or an invalid quantity there, with HTTP 200. Ignoring that field is
 * the single most common headless-Shopify bug.
 */

export const CREATE_CART = /* GraphQL */ `
  ${CART_PREAMBLE}
  mutation CreateCart($lines: [CartLineInput!]) {
    cartCreate(input: { lines: $lines }) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const ADD_CART_LINES = /* GraphQL */ `
  ${CART_PREAMBLE}
  mutation AddCartLines($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const UPDATE_CART_LINES = /* GraphQL */ `
  ${CART_PREAMBLE}
  mutation UpdateCartLines($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const REMOVE_CART_LINES = /* GraphQL */ `
  ${CART_PREAMBLE}
  mutation RemoveCartLines($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;

/**
 * Applies or clears discount codes on a cart.
 *
 * Shopify replaces the whole set rather than adding to it, so clearing a
 * redemption is this same mutation with an empty array. A code it refuses
 * comes back with `applicable: false` and HTTP 200 — never as an error.
 */
export const UPDATE_CART_DISCOUNT_CODES = /* GraphQL */ `
  ${CART_PREAMBLE}
  mutation UpdateCartDiscountCodes($cartId: ID!, $discountCodes: [String!]!) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart {
        ...CartFields
      }
      userErrors {
        field
        message
      }
    }
  }
`;
