import { localePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * The signed-out account page.
 *
 * Two versions of the same screen. With a store connected it starts the real
 * OAuth handshake; without one it offers the demo, and says plainly that it is
 * a demo. The alternative — a sign-in form that silently does nothing on a
 * showcase build — is the kind of thing a client discovers in a meeting.
 */
export function SignedOut({
  locale,
  dict,
  canSignIn,
  failed,
}: {
  locale: Locale;
  dict: Dictionary;
  canSignIn: boolean;
  failed: boolean;
}) {
  return (
    <div className="mx-auto max-w-[82rem] px-4 py-20 sm:px-6">
      <div className="max-w-[46ch]">
        <h1 className="display text-[length:var(--text-title)] leading-[1.15] font-medium text-balance">
          {canSignIn ? dict.account.signInHeading : dict.account.demoHeading}
        </h1>

        <p className="mt-5 text-[length:var(--text-body)] text-[var(--color-ink-soft)]">
          {canSignIn ? dict.account.signInBody : dict.account.demoBody}
        </p>

        {failed && (
          <p
            role="status"
            className="mt-6 border-s-2 border-[var(--color-critical)] ps-3 text-[length:var(--text-meta)] text-[var(--color-ink)]"
          >
            {dict.account.signInFailed}
          </p>
        )}

        {canSignIn ? (
          <a
            href={`/api/account/login?returnTo=${encodeURIComponent(localePath(locale, '/account'))}`}
            className="mt-8 inline-block bg-[var(--color-ink)] px-8 py-4 text-[length:var(--text-meta)] font-medium tracking-[0.04em] text-[var(--color-paper)] uppercase transition-transform duration-200 hover:-translate-y-0.5"
          >
            {dict.account.signInCta}
          </a>
        ) : (
          <form action="/api/account/demo" method="post" className="mt-8">
            <input
              type="hidden"
              name="returnTo"
              value={localePath(locale, '/account')}
              readOnly
            />
            <button
              type="submit"
              className="bg-[var(--color-ink)] px-8 py-4 text-[length:var(--text-meta)] font-medium tracking-[0.04em] text-[var(--color-paper)] uppercase transition-transform duration-200 hover:-translate-y-0.5"
            >
              {dict.account.demoEnter}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
