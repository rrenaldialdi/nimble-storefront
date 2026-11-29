'use client';

import { useMemo, useState } from 'react';

import { useCart } from '@/components/cart/CartProvider';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { interpolate } from '@/lib/i18n/dictionaries';
import { formatMoney } from '@/lib/money';
import type { Product, ProductVariant } from '@/lib/shopify/types';

/**
 * Variant selection and add to cart.
 *
 * Three states most storefronts get wrong, handled here:
 *   - A size that exists but is sold out is shown and disabled, not hidden.
 *     Hiding it loses the information that the brand makes that size.
 *   - No size chosen yet disables the button with a label that says what to do,
 *     rather than silently failing on click.
 *   - Low stock is surfaced from `quantityAvailable`, but only when Shopify
 *     actually tracks it. Null means untracked, which is not zero.
 */

const LOW_STOCK_THRESHOLD = 5;

function optionValue(variant: ProductVariant, name: string): string | undefined {
  return variant.selectedOptions.find((option) => option.name.toLowerCase() === name.toLowerCase())
    ?.value;
}

export function ProductPurchase({ product, dict }: { product: Product; dict: Dictionary }) {
  const sizeOption = product.options.find((option) => /size|ukuran/i.test(option.name));
  const sizes = sizeOption?.values ?? [];

  // With one variant there is nothing to choose, so preselect it.
  const [selectedSize, setSelectedSize] = useState<string | null>(
    sizes.length === 1 ? (sizes[0] ?? null) : null,
  );

  const { add, isPending } = useCart();

  const variantBySize = useMemo(() => {
    const map = new Map<string, ProductVariant>();
    for (const variant of product.variants) {
      const size = sizeOption ? optionValue(variant, sizeOption.name) : variant.title;
      if (size) map.set(size, variant);
    }
    return map;
  }, [product.variants, sizeOption]);

  const selectedVariant = selectedSize ? variantBySize.get(selectedSize) : undefined;
  const activeVariant = selectedVariant ?? product.variants[0];
  const canBuy = Boolean(selectedVariant?.availableForSale) && !isPending;

  const lowStock =
    selectedVariant?.quantityAvailable !== null &&
    selectedVariant?.quantityAvailable !== undefined &&
    selectedVariant.quantityAvailable > 0 &&
    selectedVariant.quantityAvailable <= LOW_STOCK_THRESHOLD
      ? selectedVariant.quantityAvailable
      : null;

  return (
    <div>
      <p className="measure mt-2 text-[length:var(--text-lead)] text-[var(--color-ink-soft)]">
        {activeVariant ? formatMoney(activeVariant.price) : null}
      </p>

      {sizes.length > 1 && (
        <fieldset className="mt-8">
          <legend className="meta mb-3">{dict.product.size}</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const variant = variantBySize.get(size);
              const soldOut = !variant?.availableForSale;
              const isSelected = selectedSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={soldOut}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedSize(size)}
                  className={[
                    'num relative min-w-14 border px-4 py-2.5 text-center text-[length:var(--text-meta)] transition-colors',
                    isSelected
                      ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                      : 'border-[var(--color-rule-strong)] hover:border-[var(--color-ink)]',
                    soldOut
                      ? 'cursor-not-allowed text-[var(--color-ink-faint)] line-through hover:border-[var(--color-rule-strong)]'
                      : '',
                  ].join(' ')}
                >
                  {size}
                  {soldOut && <span className="sr-only"> — {dict.product.outOfStockSize}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div aria-live="polite" className="mt-3 min-h-5">
        {lowStock !== null && (
          <p className="meta text-[var(--color-critical)]">
            {interpolate(dict.product.lowStock, { count: lowStock })}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={!canBuy}
        onClick={() => selectedVariant && add(selectedVariant.id)}
        className="mt-4 w-full bg-[var(--color-ink)] px-6 py-4 text-[length:var(--text-meta)] font-medium tracking-[0.04em] text-[var(--color-paper)] uppercase transition-opacity disabled:cursor-not-allowed disabled:border disabled:border-[var(--color-rule-strong)] disabled:bg-transparent disabled:text-[var(--color-ink-faint)]"
      >
        {!product.availableForSale
          ? dict.product.soldOut
          : isPending
            ? dict.product.adding
            : !selectedSize
              ? dict.product.selectSize
              : !selectedVariant?.availableForSale
                ? dict.product.soldOut
                : dict.product.addToCart}
      </button>
    </div>
  );
}
