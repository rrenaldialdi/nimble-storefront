'use client';

import { useEffect, useState, useTransition } from 'react';

import { clearPoints, redeemableNow, redeemPoints } from '@/lib/loyalty/actions';
import { DEFAULT_RULES } from '@/lib/loyalty/rules';
import type { CartDiscount } from '@/lib/shopify/types';
import { localePath, type Locale } from '@/lib/i18n/config';
import { interpolate, type Dictionary } from '@/lib/i18n/dictionaries';
import { formatMoney } from '@/lib/money';
import type { Cart } from '@/lib/shopify/types';

/**
 * Spending points in the cart.
 *
 * It only appears once there is something to spend. A redeem box showing
 * "0 points" to a customer who has none is a reminder that they are not
 * getting a discount, which is the opposite of what it is for.
 *
 * The maximum is computed on the server against the real balance and the real
 * subtotal, so the number offered here is always one the server will accept.
 * Offering a number that is then refused is the specific failure this avoids.
 */

interface Offer {
  balance: number;
  max: number;
  minimum: number;
  step: number;
}

function refusalCopy(
  reason: string,
  dict: Dictionary,
): string {
  switch (reason) {
    case 'below_minimum':
      return interpolate(dict.points.refusedBelowMinimum, {
        min: DEFAULT_RULES.minimumRedeem.toLocaleString('id-ID'),
      });
    case 'not_a_step':
      return interpolate(dict.points.refusedNotAStep, {
        step: DEFAULT_RULES.redeemStep.toLocaleString('id-ID'),
      });
    case 'exceeds_balance':
      return dict.points.refusedExceedsBalance;
    case 'exceeds_cart_share':
      return interpolate(dict.points.refusedExceedsCartShare, {
        percent: Math.round(DEFAULT_RULES.maxShareOfSubtotal * 100),
      });
    case 'empty_cart':
      return dict.points.refusedEmptyCart;
    case 'signed_out':
      return dict.points.redeemSignIn;
    default:
      return dict.points.redeemError;
  }
}

export function PointsRedeem({
  cart,
  locale,
  dict,
  onCart,
}: {
  cart: Cart;
  locale: Locale;
  dict: Dictionary;
  onCart: (cart: Cart) => void;
}) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const applied: CartDiscount | null = cart.discount;

  // Reloaded whenever the cart changes, because the ceiling moves with the
  // subtotal: removing a line can make an applied redemption too large.
  useEffect(() => {
    let cancelled = false;
    void redeemableNow()
      .then((result) => {
        if (!cancelled) setOffer(result);
      })
      .catch(() => {
        // Signed out, or no store. The widget simply does not appear.
      });
    return () => {
      cancelled = true;
    };
  }, [cart.cost.subtotal.amount, cart.discount?.code]);

  if (applied?.points) {
    return (
      <div className="mt-4 border-t border-[var(--color-rule)] pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[length:var(--text-meta)]">
            {interpolate(dict.points.redeemApplied, {
              points: applied.points.toLocaleString('id-ID'),
              value: formatMoney(applied.amount),
            })}
          </span>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const result = await clearPoints();
                if (result.ok && result.cart) onCart(result.cart);
              })
            }
            className="meta shrink-0 hover:text-[var(--color-critical)] disabled:opacity-40"
          >
            {dict.points.redeemRemove}
          </button>
        </div>
      </div>
    );
  }

  // Nothing worth offering: no session, no balance, or a cart too small for
  // the minimum redemption.
  if (!offer || offer.max < offer.minimum) return null;

  const apply = (points: number) =>
    startTransition(async () => {
      setRefusal(null);
      const result = await redeemPoints(points);
      if (result.ok && result.cart) {
        onCart(result.cart);
      } else if (!result.ok) {
        setRefusal(result.reason);
      }
    });

  return (
    <div className="mt-4 border-t border-[var(--color-rule)] pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="meta">{dict.points.redeem}</span>
        <span className="measure text-[length:var(--text-meta)] text-[var(--color-ink-soft)]">
          {offer.balance.toLocaleString('id-ID')} {dict.points.unit}
        </span>
      </div>

      <button
        type="button"
        disabled={isPending}
        onClick={() => apply(offer.max)}
        className="mt-3 w-full border border-[var(--color-ink)] px-4 py-2.5 text-[length:var(--text-meta)] font-medium tracking-[0.04em] uppercase transition-colors hover:bg-[var(--color-ink)] hover:text-[var(--color-paper)] disabled:opacity-40"
      >
        {isPending
          ? dict.points.redeemApplying
          : interpolate(dict.points.redeemMax, {
              points: offer.max.toLocaleString('id-ID'),
            })}
      </button>

      {refusal && (
        <p role="alert" className="mt-2 text-[length:var(--text-meta)] text-[var(--color-critical)]">
          {refusalCopy(refusal, dict)}{' '}
          {refusal === 'signed_out' && (
            <a
              href={localePath(locale, '/account')}
              className="underline underline-offset-4"
            >
              {dict.account.signIn}
            </a>
          )}
        </p>
      )}
    </div>
  );
}
