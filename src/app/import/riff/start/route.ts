import { NextResponse } from "next/server";
import {
  HANDOFF_COOKIE,
  HANDOFF_TTL_S,
  handoffCookie,
  readTicket,
} from "@/lib/riff";

/**
 * GET /import/riff/start?ticket=… — where Riff's ticket is checked, once.
 * A good ticket becomes the writer's place (a signed, httpOnly cookie for
 * an hour, so signing up never races the ticket's ten minutes) and the
 * writer goes on to the receive page with the ticket out of the address.
 * A bad or expired one goes there too, to be told so.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const handoff = readTicket(url.searchParams.get("ticket") ?? "");
  const next = new URL("/import/riff", url);
  if (!handoff) {
    next.searchParams.set("error", "expired");
    return NextResponse.redirect(next, 303);
  }
  const res = NextResponse.redirect(next, 303);
  res.cookies.set(HANDOFF_COOKIE, handoffCookie(handoff), {
    httpOnly: true,
    secure: url.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: HANDOFF_TTL_S,
  });
  return res;
}
