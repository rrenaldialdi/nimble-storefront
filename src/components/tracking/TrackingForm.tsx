'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';

import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/config';
import { lookupShipment, type TrackingLookupState } from '@/lib/tracking/actions';
import { COURIERS } from '@/lib/tracking/couriers';
import { isTerminal, STATUS_COPY } from '@/lib/tracking/types';

/**
 * Tracking form and result.
 *
 * The result is a split chart too — a shipment's history is a list of timed
 * events, which is the same shape as a set of race splits. That reuse is the
 * direction doing real work rather than decorating.
 */

function SubmitButton({ dict }: { dict: Dictionary }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-[var(--color-ink)] px-6 py-3 font-medium text-[var(--color-paper)] disabled:opacity-60"
    >
      {pending ? dict.track.searching : dict.track.submit}
    </button>
  );
}

export function TrackingForm({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [state, formAction] = useActionState<TrackingLookupState, FormData>(lookupShipment, {
    status: 'idle',
  });

  return (
    <div>
      <form action={formAction} className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="courier" className="meta">
            {dict.track.courier}
          </label>
          <select
            id="courier"
            name="courier"
            required
            defaultValue="jne"
            className="border border-[var(--color-rule-strong)] bg-[var(--color-paper)] px-3 py-2.5"
          >
            {COURIERS.map((courier) => (
              <option key={courier.code} value={courier.code}>
                {courier.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <label htmlFor="trackingNumber" className="meta">
            {dict.track.trackingNumber}
          </label>
          <input
            id="trackingNumber"
            name="trackingNumber"
            required
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
            pattern="[A-Za-z0-9\-]+"
            className="measure border border-[var(--color-rule-strong)] bg-[var(--color-paper)] px-3 py-2.5 tracking-wide"
          />
        </div>

        <SubmitButton dict={dict} />
      </form>

      <div aria-live="polite" className="mt-10">
        {state.status === 'invalid' && (
          <p className="text-[var(--color-critical)]">{dict.track.notFound}</p>
        )}
        {state.status === 'not_found' && (
          <p className="text-[var(--color-critical)]">{dict.track.notFound}</p>
        )}
        {state.status === 'error' && (
          <p className="text-[var(--color-critical)]">{dict.track.error}</p>
        )}
        {state.status === 'unavailable' && (
          <p className="border border-dashed border-[var(--color-rule-strong)] px-4 py-3 text-[var(--color-ink-soft)]">
            {dict.track.unavailable}
          </p>
        )}

        {state.status === 'found' && (
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--color-rule)] pb-3">
              <div>
                <p className="measure num text-[length:var(--text-lead)]">
                  {state.shipment.trackingNumber}
                </p>
                <p className="meta mt-1">{state.shipment.courierName}</p>
              </div>
              <p
                className={
                  isTerminal(state.shipment.status)
                    ? 'bg-[var(--color-signal)] px-3 py-1 font-medium text-[var(--color-on-signal)]'
                    : 'font-medium'
                }
              >
                {STATUS_COPY[state.shipment.status][locale]}
              </p>
            </div>

            {state.shipment.estimatedDelivery && (
              <p className="meta mt-3">
                {dict.track.estimatedDelivery}: {state.shipment.estimatedDelivery}
              </p>
            )}

            <h2 className="meta mt-8 mb-1">{dict.track.history}</h2>
            <ol className="border-t border-[var(--color-rule)]">
              {state.shipment.events.map((event, index) => (
                <li
                  key={`${event.occurredAt}-${index}`}
                  className="grid grid-cols-[2.5rem_1fr] items-start gap-4 border-b border-[var(--color-rule)] py-3"
                >
                  <span className="meta num">{String(index + 1).padStart(2, '0')}</span>
                  <span>
                    <span className="block font-medium">{STATUS_COPY[event.status][locale]}</span>
                    <span className="meta mt-0.5 block tracking-normal normal-case">
                      {event.rawDescription}
                    </span>
                    <time
                      dateTime={event.occurredAt}
                      className="measure mt-1 block text-[length:var(--text-meta)] text-[var(--color-ink-faint)]"
                    >
                      {new Date(event.occurredAt).toLocaleString(
                        locale === 'id' ? 'id-ID' : 'en-GB',
                      )}
                    </time>
                  </span>
                </li>
              ))}
            </ol>

            {state.shipment.externalUrl && (
              <a
                href={state.shipment.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="meta mt-4 inline-block border-b border-[var(--color-ink)] pb-0.5 hover:text-[var(--color-ink)]"
              >
                {dict.track.openCourierPage}
              </a>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
