/**
 * GraphQL documents.
 *
 * Kept as plain strings in one file rather than scattered through components,
 * so the exact surface we request from Shopify is reviewable in one read. Every
 * query selects explicit fields — no wildcard fragments — which keeps response
 * size down and makes a schema change a visible diff.
 */

const IMAGE_FRAGMENT = /* GraphQL */ `
  fragment ImageFields on Image {
    url
    altText
    width
    height
  }
`;

const MONEY_FRAGMENT = /* GraphQL */ `
  fragment MoneyFields on MoneyV2 {
    amount
    currencyCode
  }
`;

const VARIANT_FRAGMENT = /* GraphQL */ `
  fragment VariantFields on ProductVariant {
    id
    sku
    title
    availableForSale
    quantityAvailable
    price {
      ...MoneyFields
    }
    compareAtPrice {
      ...MoneyFields
    }
    selectedOptions {
      name
      value
    }
    image {
      ...ImageFields
    }
  }
`;

const PRODUCT_FRAGMENT = /* GraphQL */ `
  fragment ProductFields on Product {
    id
    handle
    title
    description
    descriptionHtml
    availableForSale
    productType
    tags
    updatedAt
    seo {
      title
      description
    }
    featuredImage {
      ...ImageFields
    }
    images(first: 12) {
      nodes {
        ...ImageFields
      }
    }
    options {
      id
      name
      values: optionValues {
        name
      }
    }
    priceRange {
      minVariantPrice {
        ...MoneyFields
      }
      maxVariantPrice {
        ...MoneyFields
      }
    }
    variants(first: 100) {
      nodes {
        ...VariantFields
      }
    }
    # Structured product facts. Namespace and keys are fixed in docs/TAXONOMY.md.
    metafields(
      identifiers: [
        { namespace: "nimble", key: "fabric" }
        { namespace: "nimble", key: "composition" }
        { namespace: "nimble", key: "care" }
        { namespace: "nimble", key: "size_chart" }
      ]
    ) {
      key
      value
      type
    }
  }
`;

const PRODUCT_SUMMARY_FRAGMENT = /* GraphQL */ `
  fragment ProductSummaryFields on Product {
    id
    handle
    title
    availableForSale
    tags
    productType
    publishedAt
    featuredImage {
      ...ImageFields
    }
    priceRange {
      minVariantPrice {
        ...MoneyFields
      }
      maxVariantPrice {
        ...MoneyFields
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        ...MoneyFields
      }
    }
    variants(first: 25) {
      nodes {
        sku
      }
    }
  }
`;

export const GET_PRODUCT_BY_HANDLE = /* GraphQL */ `
  ${IMAGE_FRAGMENT}
  ${MONEY_FRAGMENT}
  ${VARIANT_FRAGMENT}
  ${PRODUCT_FRAGMENT}
  query GetProductByHandle($handle: String!) {
    product(handle: $handle) {
      ...ProductFields
    }
  }
`;

export const LIST_PRODUCTS = /* GraphQL */ `
  ${IMAGE_FRAGMENT}
  ${MONEY_FRAGMENT}
  ${PRODUCT_SUMMARY_FRAGMENT}
  query ListProducts($first: Int!, $after: String, $query: String, $sortKey: ProductSortKeys) {
    products(first: $first, after: $after, query: $query, sortKey: $sortKey) {
      nodes {
        ...ProductSummaryFields
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const GET_COLLECTION_WITH_PRODUCTS = /* GraphQL */ `
  ${IMAGE_FRAGMENT}
  ${MONEY_FRAGMENT}
  ${PRODUCT_SUMMARY_FRAGMENT}
  query GetCollection($handle: String!, $first: Int!, $after: String) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      image {
        ...ImageFields
      }
      seo {
        title
        description
      }
      products(first: $first, after: $after) {
        nodes {
          ...ProductSummaryFields
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

export const LIST_COLLECTIONS = /* GraphQL */ `
  ${IMAGE_FRAGMENT}
  query ListCollections($first: Int!) {
    collections(first: $first) {
      nodes {
        id
        handle
        title
        description
        image {
          ...ImageFields
        }
        seo {
          title
          description
        }
      }
    }
  }
`;

/** Handles only — used to generate static params without pulling full products. */
export const LIST_PRODUCT_HANDLES = /* GraphQL */ `
  query ListProductHandles($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      nodes {
        handle
        updatedAt
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

/**
 * Shared by the cart query and all three cart mutations. Declared before its
 * consumers so module evaluation order is never in question.
 */
export const CART_FRAGMENT = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    discountCodes {
      code
      applicable
    }
    discountAllocations {
      discountedAmount {
        ...MoneyFields
      }
    }
    cost {
      subtotalAmount {
        ...MoneyFields
      }
      totalTaxAmount {
        ...MoneyFields
      }
      totalAmount {
        ...MoneyFields
      }
    }
    lines(first: 100) {
      nodes {
        id
        quantity
        cost {
          totalAmount {
            ...MoneyFields
          }
          amountPerQuantity {
            ...MoneyFields
          }
        }
        merchandise {
          ... on ProductVariant {
            id
            title
            sku
            selectedOptions {
              name
              value
            }
            image {
              ...ImageFields
            }
            product {
              handle
              title
            }
          }
        }
      }
    }
  }
`;

/** The preamble every cart document needs: image + money + the cart fragment. */
export const CART_PREAMBLE = `${IMAGE_FRAGMENT}\n${MONEY_FRAGMENT}\n${CART_FRAGMENT}`;

export const GET_CART = /* GraphQL */ `
  ${CART_PREAMBLE}
  query GetCart($id: ID!) {
    cart(id: $id) {
      ...CartFields
    }
  }
`;

/**
 * Editable page content.
 *
 * Metaobjects are queried by type rather than by handle so that adding a second
 * banner in the admin needs no deploy — the storefront asks for every banner
 * and decides what is live from each one's own schedule.
 *
 * `@inContext(language:)` is what makes the Indonesian and English copy come
 * from Shopify's own translations rather than from two sets of fields the
 * client would have to keep in sync by hand.
 */
export const LIST_METAOBJECTS = /* GraphQL */ `
  ${IMAGE_FRAGMENT}
  query ListMetaobjects($type: String!, $first: Int!, $language: LanguageCode!)
  @inContext(language: $language) {
    metaobjects(type: $type, first: $first) {
      nodes {
        id
        handle
        type
        fields {
          key
          value
          reference {
            ... on MediaImage {
              image {
                ...ImageFields
              }
            }
          }
        }
      }
    }
  }
`;
