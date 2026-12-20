import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** Who's asking: the signed-in writer's id and email. */
export interface SignedIn {
  id: string;
  email: string | undefined;
}

/**
 * The signed-in writer, or null, from their session token, checked here
 * against Supabase's published signing keys (cached): no call to Supabase,
 * so it's cheap enough for every save. Use it for "whose request is this?",
 * which is nearly everything. A sign-out on another device counts once that
 * token runs out (within the hour); where the account itself matters (its
 * email confirmed, deleting it), use `getUser()`.
 */
export const getSignedIn = cache(async (): Promise<SignedIn | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const email = data.claims.email;
  return { id, email: typeof email === "string" ? email : undefined };
});

/** The signed-in user's account as Supabase has it now (asks Supabase), or
 * null. Only where the account itself matters: see `getSignedIn`. */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** For pages / server actions: redirects to /login when signed out. */
export async function requireUser(): Promise<SignedIn> {
  const user = await getSignedIn();
  if (!user) redirect("/login");
  return user;
}

/**
 * For API route handlers. Use on EVERY protected route:
 *   const auth = await requireAuth();
 *   if (auth instanceof NextResponse) return auth;
 *   const user = auth;
 */
export async function requireAuth(): Promise<SignedIn | NextResponse> {
  const user = await getSignedIn();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return user;
}
