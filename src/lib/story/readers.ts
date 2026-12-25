import { type NextRequest, userAgent } from "next/server";

/**
 * A request from a reader's own browser, for counting views and clicks: not
 * a prefetch, a crawler, or another site. "none" (no page behind the
 * request) counts: apps' built-in browsers open a new tab as a fresh visit,
 * and that's where many Substack readers are. So does a browser too old to
 * say.
 */
export function isFromReader(request: NextRequest): boolean {
  const { headers } = request;
  const from = headers.get("sec-fetch-site");
  return (
    (from === null || from === "same-origin" || from === "none") &&
    !/prefetch|preview/i.test(
      `${headers.get("sec-purpose") ?? ""} ${headers.get("purpose") ?? ""}`
    ) &&
    !userAgent(request).isBot
  );
}
