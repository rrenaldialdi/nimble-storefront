import type { Money } from '@/lib/shopify/types';

/**
 * Currency formatting.
 *
 * IDR is the reason this file exists. Shopify returns decimal strings
 * ('375000.0') and Intl will happily render 'Rp375.000,00' for a currency that
 * nobody writes with decimals. Every amount in the app goes through here.
 */

const ZERO_DECIMAL_CURRENCIES = new Set(['IDR', 'JPY', 'KRW', 'VND']);

/** Parses Shopify's decimal string into an integer amount. */
export function parseMoney(amount: string, currencyCode: string): Money {
  const value = Number.parseFloat(amount);
  if (!Number.isFinite(value)) {
    throw new TypeError(`Unparseable money amount: ${amount}`);
  }
  return {
    amount: ZERO_DECIMAL_CURRENCIES.has(currencyCode) ? Math.round(value) : value,
    currencyCode,
  };
}

export function formatMoney(money: Money, locale = 'id-ID'): string {
  const zeroDecimal = ZERO_DECIMAL_CURRENCIES.has(money.currencyCode);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: money.currencyCode,
    minimumFractionDigits: zeroDecimal ? 0 : 2,
    maximumFractionDigits: zeroDecimal ? 0 : 2,
  }).format(money.amount);
}

/**
 * Formats a price range. Collapses to a single value when both ends match,
 * which is the common case for apparel priced the same across sizes.
 */
export function formatMoneyRange(min: Money, max: Money, locale = 'id-ID'): string {
  if (min.amount === max.amount && min.currencyCode === max.currencyCode) {
    return formatMoney(min, locale);
  }
  return `${formatMoney(min, locale)} – ${formatMoney(max, locale)}`;
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currencyCode !== b.currencyCode) {
    throw new TypeError(`Cannot add ${a.currencyCode} to ${b.currencyCode}`);
  }
  return { amount: a.amount + b.amount, currencyCode: a.currencyCode };
}

export function multiplyMoney(money: Money, factor: number): Money {
  return { amount: Math.round(money.amount * factor), currencyCode: money.currencyCode };
}

/** Percentage saved, rounded down. Returns null when there is no real discount. */
export function discountPercent(price: Money, compareAt: Money | null): number | null {
  if (!compareAt || compareAt.amount <= price.amount) return null;
  return Math.floor(((compareAt.amount - price.amount) / compareAt.amount) * 100);
}
