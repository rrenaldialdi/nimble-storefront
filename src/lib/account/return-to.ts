/**
 * Where to send a customer after signing in.
 *
 * The value arrives in a query string, so it is attacker-controlled. Anything
 * that is not a plain local path is discarded: a bare `new URL(value, origin)`
 * happily accepts `//evil.example` and `https://evil.example`, and an open
 * redirect on a login route is how a phishing page borrows a real domain.
 */
export function safeReturnTo(value: string | null, fallback = '/account'): string {
  if (!value) return fallback;
  // Must start with exactly one slash, and carry no scheme or authority.
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  if (value.includes('\\') || /^\/\s*\//.test(value)) return fallback;
  // A control character can smuggle a header or truncate the path.
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value;
}
