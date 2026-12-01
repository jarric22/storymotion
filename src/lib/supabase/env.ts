// Vercel's Supabase integration injects these automatically when the Supabase
// project is connected to the Vercel project (Storage tab). Locally they come
// from .env.local, pulled with `vercel env pull` (see SETUP.md).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
