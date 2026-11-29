/**
 * Sign out.
 *
 * A form POST rather than a link, so that no prefetch, no crawler and no
 * embedded image can sign a customer out by being loaded.
 */
export function SignOutButton({ label }: { label: string }) {
  return (
    <form action="/api/account/logout" method="post">
      <button
        type="submit"
        className="meta whitespace-nowrap hover:text-[var(--color-ink)]"
      >
        {label}
      </button>
    </form>
  );
}
