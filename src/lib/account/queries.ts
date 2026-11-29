/**
 * Customer Account API documents.
 *
 * A different API from the Storefront one, with a different schema. Two
 * differences bite immediately and are the reason `normalize.ts` exists: the
 * email and phone are objects rather than strings, and an order carries two
 * independent statuses — whether it is paid and whether it has shipped.
 */

export const GET_CUSTOMER = /* GraphQL */ `
  query GetCustomer {
    customer {
      id
      displayName
      firstName
      lastName
      creationDate
      emailAddress {
        emailAddress
      }
      phoneNumber {
        phoneNumber
      }
      defaultAddress {
        id
        firstName
        lastName
        address1
        address2
        city
        zoneCode
        territoryCode
        zip
        phoneNumber
      }
      addresses(first: 10) {
        nodes {
          id
          firstName
          lastName
          address1
          address2
          city
          zoneCode
          territoryCode
          zip
          phoneNumber
        }
      }
    }
  }
`;

export const LIST_ORDERS = /* GraphQL */ `
  query ListOrders($first: Int!) {
    customer {
      orders(first: $first, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          fulfillmentStatus
          statusPageUrl
          subtotal {
            amount
            currencyCode
          }
          totalShipping {
            amount
            currencyCode
          }
          totalPrice {
            amount
            currencyCode
          }
          fulfillments(first: 5) {
            nodes {
              trackingInformation {
                number
              }
            }
          }
          lineItems(first: 25) {
            nodes {
              id
              title
              variantTitle
              quantity
              image {
                url
                altText
                width
                height
              }
              totalPrice {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  }
`;
