/** Pages that are never counted: admin, and sign-in steps that carry a token. */
const SKIP = /^\/(admin|auth)(\/|$)/;

/** Only the page is sent, never what comes after it: that can hold a search or a sign-in token. */
export function cleanUrl(url: string): string | null {
  const page = new URL(url);
  return SKIP.test(page.pathname) ? null : page.origin + page.pathname;
}
