'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

import { formatMoney } from '@/lib/money';
import { PointsRedeem } from './PointsRedeem';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { localePath, type Locale } from '@/lib/i18n/config';
import { useCart } from './CartProvider';

/**
 * Cart drawer.
 *
 * Operate mode: the job is completing a purchase, so this is precise rather
 * than expressive. Brand lives in the rules, the tabular figures and the
 * signal marker — not in decoration that gets in the way.
 *
 * Accessibility: a real dialog. Escape closes, focus moves in on open and
 * returns on close, and the background is inert to screen readers.
 */

export function CartDrawer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { cart, isOpen, isPending, error, close, setQuantity, replace } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);

    // Stop the page behind scrolling while the drawer owns the viewport.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  const lines = cart?.lines ?? [];
  const isEmpty = lines.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={dict.nav.close}
        onClick={close}
        className="absolute inset-0 bg-[var(--color-ink)]/35"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={dict.cart.title}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-md flex-col border-l border-[var(--color-rule)] bg-[var(--color-paper)] outline-none"
      >
        <header className="flex items-baseline justify-between border-b border-[var(--color-rule)] px-5 py-4">
          <h2 className="text-[length:var(--text-lead)] font-semibold tracking-[-0.02em]">
            {dict.cart.title}
          </h2>
          <button type="button" onClick={close} className="meta hover:text-[var(--color-ink)]">
            {dict.nav.close}
          </button>
        </header>

        {isEmpty ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-4 px-5">
            <p className="text-[var(--color-ink-soft)]">{dict.cart.empty}</p>
            <Link
              href={localePath(locale, '/shop')}
              onClick={close}
              className="border-b border-[var(--color-ink)] pb-0.5 font-medium"
            >
              {dict.cart.emptyAction}
            </Link>
          </div>
        ) : (
          <ul className="flex-1 overflow-y-auto">
            {lines.map((line, index) => (
              <li
                key={line.id}
                className="row-hoverable relative flex gap-4 border-b border-[var(--color-rule)] px-5 py-4"
              >
                <span className="row-marker" aria-hidden="true" />
                <span className="meta num w-6 shrink-0 pt-1">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[var(--color-paper-sunk)]">
                  {line.merchandise.image ? (
                    <Image
                      src={line.merchandise.image.url}
                      alt={line.merchandise.image.altText}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    href={localePath(locale, `/products/${line.merchandise.product.handle}`)}
                    onClick={close}
                    className="block truncate font-medium"
                  >
                    {line.merchandise.product.title}
                  </Link>
                  <p className="measure mt-0.5 text-[length:var(--text-meta)] text-[var(--color-ink-soft)]">
                    {line.merchandise.selectedOptions.map((o) => o.value).join(' · ')}
                  </p>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex items-center border border-[var(--color-rule-strong)]">
                      <button
                        type="button"
                        aria-label={dict.cart.decrease}
                        disabled={isPending}
                        onClick={() => setQuantity(line.id, line.quantity - 1)}
                        className="px-2.5 py-1 leading-none disabled:opacity-40"
                      >
                        −
                      </button>
                      <output className="num min-w-7 px-1 text-center text-[length:var(--text-meta)]">
                        {line.quantity}
                      </output>
                      <button
                        type="button"
                        aria-label={dict.cart.increase}
                        disabled={isPending}
                        onClick={() => setQuantity(line.id, line.quantity + 1)}
                        className="px-2.5 py-1 leading-none disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.id, 0)}
                      disabled={isPending}
                      className="meta hover:text-[var(--color-critical)] disabled:opacity-40"
                    >
                      {dict.cart.remove}
                    </button>
                  </div>
                </div>

                <span className="measure num shrink-0 pt-1 text-[length:var(--text-meta)]">
                  {formatMoney(line.cost.total)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {!isEmpty && cart ? (
          <footer className="border-t border-[var(--color-rule)] px-5 py-4">
            {error ? (
              <p
                role="alert"
                className="mb-3 text-[length:var(--text-meta)] text-[var(--color-critical)]"
              >
                {dict.cart.error}
              </p>
            ) : null}

            <div className="flex items-baseline justify-between">
              <span className="meta">{dict.cart.subtotal}</span>
              <span className="measure num text-[length:var(--text-lead)] font-medium">
                {formatMoney(cart.cost.subtotal)}
              </span>
            </div>

            {cart.discount && (
              <>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="meta">
                    {cart.discount.points ? dict.points.redeemed : cart.discount.code}
                  </span>
                  <span className="measure num text-[length:var(--text-meta)]">
                    −{formatMoney(cart.discount.amount)}
                  </span>
                </div>

                {/* With a discount applied, the subtotal is no longer what the
                    customer pays. Leaving the total off is how someone reaches
                    checkout expecting a different number. */}
                <div className="mt-2 flex items-baseline justify-between border-t border-[var(--color-rule)] pt-2">
                  <span className="meta text-[var(--color-ink)]">{dict.cart.total}</span>
                  <span className="measure num text-[length:var(--text-lead)] font-medium">
                    {formatMoney(cart.cost.total)}
                  </span>
                </div>
              </>
            )}

            <p className="meta mt-1 tracking-normal normal-case">{dict.cart.shippingNote}</p>

            <PointsRedeem cart={cart} locale={locale} dict={dict} onCart={replace} />

            {cart.checkoutUrl ? (
              <a
                href={cart.checkoutUrl}
                className="mt-4 block bg-[var(--color-ink)] px-5 py-3 text-center font-medium text-[var(--color-paper)]"
              >
                {dict.cart.checkout}
              </a>
            ) : (
              <p className="mt-4 border border-dashed border-[var(--color-rule-strong)] px-4 py-3 text-center text-[length:var(--text-meta)] text-[var(--color-ink-soft)]">
                Checkout aktif setelah Shopify store terhubung.
              </p>
            )}
            <p className="meta mt-2 tracking-normal normal-case">{dict.cart.checkoutNote}</p>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
