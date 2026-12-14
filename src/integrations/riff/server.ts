// integration: riff
//
// Server only: everything that holds the shared secret (RIFF_ANTENNA_SECRET)
// or talks to Riff. The handoff contract is in
// `.claude/plans/riff-antenna-page.md` → step 3.

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { riffUrl } from "./config";

/**
 * The Riff handoff (`.claude/plans/riff-antenna-page.md` → step 3, "The
 * handoff contract"): Riff's ticket that brings a writer and their piece
 * here, and the signed request for the piece. Server only: it holds the
 * shared secret.
 */

/** How long the export request we sign is good for. */
const EXPORT_TTL_S = 60;
/** The most of a piece's JSON we'll read. */
const MAX_PIECE_BYTES = 5 * 1024 * 1024;
const EXPORT_TIMEOUT_MS = 10_000;

/** A writer and their piece, from a valid ticket. */
export interface RiffHandoff {
  piece: string;
  email: string;
}

/** The piece, as Riff's export sends it. */
export interface RiffPiece {
  id: string;
  /** The piece's public link (kept as the story's `sourceUrl`). */
  url: string;
  title: string;
  subtitle: string | null;
  /** The body: Riff's Tiptap → HTML, photos as `<img src>` at full size. */
  html: string;
  /** The piece's own cover image at full size, or null (none). Missing
   * from an older Riff: treated as none. */
  cover?: string | null;
  author: { name: string | null; username: string | null };
}

/** Whether the shared secret is set. Without it nothing Riff sends can be
 * trusted or signed: tickets and the held place read as run out, and Riff
 * as not set up (never a crash). */
function hasSecret(): boolean {
  return !!process.env.RIFF_ANTENNA_SECRET;
}

function secret(): string {
  const value = process.env.RIFF_ANTENNA_SECRET;
  if (!value) throw new Error("RIFF_ANTENNA_SECRET is not set");
  return value;
}

/** HMAC-SHA256 with the shared secret, as base64url. */
export function sign(text: string): string {
  return createHmac("sha256", secret()).update(text).digest("base64url");
}

/** Whether `sig` is `text`'s signature, compared in constant time. */
export function verifies(text: string, sig: string): boolean {
  if (!hasSecret()) return false;
  const expected = Buffer.from(sign(text));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * The writer and piece a ticket carries (`<payload>.<sig>`), or null when
 * it's malformed, tampered with, from another version or expired.
 */
export function readTicket(
  ticket: string,
  now = Date.now()
): RiffHandoff | null {
  const [payload, sig, extra] = ticket.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  if (!verifies(payload, sig)) return null;
  try {
    const data: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );
    if (!data || typeof data !== "object") return null;
    const { v, piece, email, exp } = data as Record<string, unknown>;
    if (v !== 1 || typeof piece !== "string" || typeof email !== "string") {
      return null;
    }
    if (typeof exp !== "number" || exp * 1000 < now) return null;
    if (!piece || !email.includes("@")) return null;
    return { piece, email: email.trim().toLowerCase() };
  } catch {
    return null;
  }
}

/** Why the piece couldn't be had. */
export type RiffPieceFailure = "not-set" | "not-found" | "unreachable";

function isPiece(data: unknown): data is RiffPiece {
  if (!data || typeof data !== "object") return false;
  const p = data as Record<string, unknown>;
  const author = p.author as Record<string, unknown> | null | undefined;
  return (
    typeof p.id === "string" &&
    typeof p.url === "string" &&
    typeof p.title === "string" &&
    (p.subtitle === null || typeof p.subtitle === "string") &&
    typeof p.html === "string" &&
    (p.cover === undefined ||
      p.cover === null ||
      typeof p.cover === "string") &&
    !!author &&
    typeof author === "object" &&
    (author.name === null || typeof author.name === "string") &&
    (author.username === null || typeof author.username === "string")
  );
}

/**
 * The writer's piece from Riff's export, by a request signed with the
 * shared secret. Riff's address is this environment's setting, never the
 * writer's input, so it's fetched directly (with a timeout and a size cap).
 */
export async function fetchRiffPiece(
  handoff: RiffHandoff
): Promise<
  { ok: true; piece: RiffPiece } | { ok: false; reason: RiffPieceFailure }
> {
  const base = riffUrl();
  if (!base || !hasSecret()) return { ok: false, reason: "not-set" };
  const exp = Math.floor(Date.now() / 1000) + EXPORT_TTL_S;
  const url = new URL(`${base}/api/antenna/piece`);
  url.searchParams.set("piece", handoff.piece);
  url.searchParams.set("email", handoff.email);
  url.searchParams.set("exp", String(exp));
  url.searchParams.set("sig", sign(`${handoff.piece}|${handoff.email}|${exp}`));

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { accept: "application/json" },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(EXPORT_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, reason: "unreachable" };
  }
  if (res.status === 404) return { ok: false, reason: "not-found" };
  if (!res.ok) return { ok: false, reason: "unreachable" };
  const length = Number(res.headers.get("content-length") ?? 0);
  if (length > MAX_PIECE_BYTES) return { ok: false, reason: "unreachable" };
  try {
    const text = await res.text();
    if (text.length > MAX_PIECE_BYTES) {
      return { ok: false, reason: "unreachable" };
    }
    const data: unknown = JSON.parse(text);
    return isPiece(data)
      ? { ok: true, piece: data }
      : { ok: false, reason: "unreachable" };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}

/**
 * Riff's write page for the piece a story came from (its `sourceUrl`), or
 * null when it didn't come from this environment's Riff. The Publish sheet
 * adds the story's link (`?antenna=`) to send it back.
 */
export function riffWriteUrl(sourceUrl: string | undefined): string | null {
  const piece = riffPieceId(sourceUrl);
  const base = riffUrl();
  return piece && base ? `${base}/write/${encodeURIComponent(piece)}` : null;
}

/**
 * The signed link back to Riff for a published story from a Riff piece
 * (the Publish sheet's "Add to your Riff piece"; contract step 3):
 * `<riff>/write/<piece>?antenna=<story link>&sig=<sign("return|<piece>|<username>/<slug>")>`,
 * the piece id bare. Riff adds the story only with a good signature; it
 * doesn't expire. Null when the story didn't come from this environment's
 * Riff. Server only: it signs with the shared secret.
 */
export function riffReturnUrl(
  sourceUrl: string | undefined,
  username: string,
  slug: string,
  site: string
): string | null {
  const piece = riffPieceId(sourceUrl);
  const write = riffWriteUrl(sourceUrl);
  if (!piece || !write || !hasSecret()) return null;
  const path = `${username}/${slug}`;
  const story = `${site.replace(/\/$/, "")}/${path}`;
  return `${write}?antenna=${encodeURIComponent(story)}&sig=${sign(`return|${piece}|${path}`)}`;
}

/** The cookie that holds a writer's place after a valid ticket. */
export const HANDOFF_COOKIE = "antenna_riff";
/** How long the writer's place is held: long enough to sign up. */
export const HANDOFF_TTL_S = 60 * 60;

const b64 = (text: string) => Buffer.from(text).toString("base64url");
const unb64 = (text: string) => Buffer.from(text, "base64url").toString();

/** The cookie's value for a handoff: `<piece>|<email>|<exp>|<sig>`, the
 * piece and email base64url so neither can hold a `|`. */
export function handoffCookie(handoff: RiffHandoff, now = Date.now()): string {
  const exp = Math.floor(now / 1000) + HANDOFF_TTL_S;
  const body = `${b64(handoff.piece)}|${b64(handoff.email)}|${exp}`;
  return `${body}|${sign(`cookie2:${body}`)}`;
}

/** How the handoff cookie is set, wherever it's set (the start route and
 * the link bar): httpOnly, for an hour, Secure in production. */
export function handoffCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: HANDOFF_TTL_S,
  };
}

/** The handoff a cookie holds, or null when it's missing, forged or old. */
export function readHandoffCookie(
  value: string | undefined,
  now = Date.now()
): RiffHandoff | null {
  if (!value) return null;
  const parts = value.split("|");
  if (parts.length !== 4) return null;
  const [piece, email, exp, sig] = parts;
  if (!verifies(`cookie2:${piece}|${email}|${exp}`, sig)) return null;
  if (Number(exp) * 1000 < now) return null;
  return { piece: unb64(piece), email: unb64(email) };
}

/**
 * A Riff piece's id from its link (its public `/read/` or `/p/` page, a
 * story's `sourceUrl`, or its `/write/` page), or null when the link isn't
 * this environment's Riff.
 */
export function riffPieceId(link: string | undefined): string | null {
  const base = riffUrl();
  if (!link || !base) return null;
  try {
    const url = new URL(link);
    // Riff answers on its address with and without `www.` (letsriff.app
    // sends readers to www.letsriff.app): a link from either is Riff's.
    const bare = (host: string) => host.replace(/^www\./, "");
    const riff = new URL(base);
    if (url.protocol !== riff.protocol || url.port !== riff.port) return null;
    if (bare(url.hostname) !== bare(riff.hostname)) return null;
    const match = url.pathname.match(/^\/(?:p|read|write)\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/** A pasted link's piece, from Riff's export: the writer's own only. */
export type RiffLinkResult =
  | {
      ok: true;
      piece: string;
      title: string;
      html: string;
      cover: string | null;
    }
  | { ok: false; reason: "not-your-riff" | "failed" };

/**
 * The writer's own Riff piece for the link bar (a pasted link), from
 * Riff's export signed with their email. A good one holds the writer's
 * place (the receive page's signed cookie), so the draft keeps the piece's
 * link (`pieceLinkFor`). The caller checks the email is confirmed.
 */
export async function readRiffLink(
  piece: string,
  email: string | undefined
): Promise<RiffLinkResult> {
  if (!email) return { ok: false, reason: "not-your-riff" };
  const handoff = { piece, email: email.trim().toLowerCase() };
  const result = await fetchRiffPiece(handoff);
  if (!result.ok) {
    return {
      ok: false,
      reason: result.reason === "not-found" ? "not-your-riff" : "failed",
    };
  }
  (await cookies()).set(
    HANDOFF_COOKIE,
    handoffCookie(handoff),
    handoffCookieOptions()
  );
  return {
    ok: true,
    piece,
    title: result.piece.title,
    html: result.piece.html,
    cover: result.piece.cover ?? null,
  };
}

/**
 * The Riff piece's public link a new draft keeps (`sourceUrl`), from the
 * writer's held place, or null. Only the piece's author, and only the
 * piece this import read (not another tab's since).
 */
export async function pieceLinkFor(
  email: string | undefined,
  piece: string
): Promise<string | null> {
  const place = readHandoffCookie((await cookies()).get(HANDOFF_COOKIE)?.value);
  const base = riffUrl();
  if (!place || !base || email?.toLowerCase() !== place.email) return null;
  if (place.piece !== piece) return null;
  return `${base}/read/${encodeURIComponent(place.piece)}`;
}
