// integration: riff

import { NextResponse } from "next/server";
import { riffUrl } from "../config";
import {
  HANDOFF_COOKIE,
  handoffCookie,
  handoffCookieOptions,
  readTicket,
} from "../server";

/**
 * GET /import/riff/start?ticket=… — where Riff's ticket is checked, once.
 * A good ticket becomes the writer's place (a signed, httpOnly cookie for
 * an hour, so signing up never races the ticket's ten minutes) and the
 * writer goes on to the receive page with the ticket out of the address.
 * A bad or expired one goes there too, to be told so.
 */
export async function GET(request: Request) {
  // Riff off (src/integrations/riff/config.ts): nothing here.
  if (!riffUrl()) return new NextResponse(null, { status: 404 });
  const url = new URL(request.url);
  const handoff = readTicket(url.searchParams.get("ticket") ?? "");
  const next = new URL("/import/riff", url);
  if (!handoff) {
    next.searchParams.set("error", "expired");
    return NextResponse.redirect(next, 303);
  }
  const res = NextResponse.redirect(next, 303);
  res.cookies.set(
    HANDOFF_COOKIE,
    handoffCookie(handoff),
    handoffCookieOptions()
  );
  return res;
}
