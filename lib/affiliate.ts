/**
 * Helpers for building affiliate tracking URLs (RedTrack-style).
 * Use these when generating links in emails, landing pages, or ad campaigns.
 */

export interface RedirectParams {
  /** Full offer/destination URL (will be URL-encoded). */
  offerUrl: string;
  /** Traffic source param 1 (e.g. campaign id). */
  sub1?: string;
  /** Traffic source param 2 (e.g. ad set). */
  sub2?: string;
  /** Traffic source param 3 (e.g. creative). */
  sub3?: string;
}

/**
 * Build the redirect URL that tracks the click and sends the user to the offer.
 * Base URL is your site; e.g. getBaseUrl() or process.env.NEXT_PUBLIC_SITE_URL.
 */
export function buildRedirectUrl(
  baseUrl: string,
  params: RedirectParams
): string {
  const u = new URL("/api/affiliate/click", baseUrl);
  u.searchParams.set("to", params.offerUrl);
  if (params.sub1) u.searchParams.set("sub1", params.sub1);
  if (params.sub2) u.searchParams.set("sub2", params.sub2);
  if (params.sub3) u.searchParams.set("sub3", params.sub3);
  return u.toString();
}

/**
 * Build the postback URL for the affiliate/merchant to call on conversion.
 * They should call: GET/POST postbackUrl?click_id={click_id}&payout=1.5&currency=USD&status=approved
 * If AFFILIATE_POSTBACK_SECRET is set, add &secret=YOUR_SECRET or use X-Postback-Secret header.
 */
export function buildPostbackUrl(baseUrl: string): string {
  const u = new URL("/api/affiliate/postback", baseUrl);
  return u.toString();
}
