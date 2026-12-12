import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { loadPhoto } from "@/lib/import/photo";

/**
 * GET /api/import/photo?url=… — one photo from a linked Google Doc or
 * Substack post, for the import (signed-in writers only; Google's and
 * Substack's photo servers only). A route rather than a server action so
 * the import can fetch several at once (server actions run one at a time).
 */
export async function GET(request: Request) {
  const user = await requireAuth();
  if (user instanceof NextResponse) return user;
  const link = new URL(request.url).searchParams.get("url") ?? "";
  const photo = await loadPhoto(link);
  if (!photo) {
    return NextResponse.json({ error: "Photo unavailable" }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(photo.bytes), {
    headers: {
      "content-type": photo.type,
      "cache-control": "private, no-store",
    },
  });
}
