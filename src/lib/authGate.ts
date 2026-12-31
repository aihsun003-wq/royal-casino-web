/** Pure auth-gate path logic (unit-tested). Guests may only see the
 * login/register screens; every internal page requires a valid session,
 * including by direct URL. APIs enforce auth themselves (401/403). */
export const PUBLIC_PAGES = ["/login", "/register"];
export const isPublicPage = (pathname: string) =>
  PUBLIC_PAGES.some(p => pathname === p || pathname.startsWith(p + "/"));

/** Decide what middleware/layout should do for a page request. */
export function gateDecision(pathname: string, hasSessionCookie: boolean, sessionValid?: boolean):
  "allow" | "to-login" | "to-home" {
  if (isPublicPage(pathname)) {
    // Already logged in -> straight into the site.
    return hasSessionCookie && sessionValid !== false ? "to-home" : "allow";
  }
  if (!hasSessionCookie) return "to-login";
  if (sessionValid === false) return "to-login"; // expired/forged cookie
  return "allow";
}
