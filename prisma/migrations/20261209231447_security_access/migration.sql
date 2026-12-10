-- Security: writes go through the server only; reserved usernames are
-- enforced in the database too.

-- ---------------------------------------------------------------------------
-- 1. Signed-in writers may READ their own rows through Supabase's public API,
--    but no longer write them. Every write goes through the app's server
--    (Prisma), which validates it. Published stories stay readable to all.
-- ---------------------------------------------------------------------------
DROP POLICY "profiles_update_own" ON "profiles";

DROP POLICY "stories_owner_all" ON "stories";
CREATE POLICY "stories_owner_read" ON "stories"
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = "author_id");

DROP POLICY "scenes_owner_all" ON "scenes";
CREATE POLICY "scenes_owner_read" ON "scenes"
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM "stories" s WHERE s."id" = "story_id" AND s."author_id" = (select auth.uid())));

DROP POLICY "beats_owner_all" ON "beats";
CREATE POLICY "beats_owner_read" ON "beats"
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM "scenes" c JOIN "stories" s ON s."id" = c."story_id" WHERE c."id" = "scene_id" AND s."author_id" = (select auth.uid())));

DROP POLICY "media_owner_all" ON "media";
CREATE POLICY "media_owner_read" ON "media"
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM "stories" s WHERE s."id" = "story_id" AND s."author_id" = (select auth.uid())));

-- ---------------------------------------------------------------------------
-- 2. Reserved usernames (the app's own top-level pages). Same list as
--    RESERVED in src/lib/username.ts: keep the two in step.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_reserved_username(name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT name = ANY (ARRAY[
    'about', 'account', 'admin', 'api', 'app', 'auth', 'blog', 'dashboard', 'dev', 'edit', 'editor', 'explore', 'help', 'home', 'login', 'logout', 'media', 'new', 'privacy', 'read', 'settings', 'signin', 'signout', 'signup', 'static', 'storymotion', 'support', 'terms'
  ])
$$;

ALTER TABLE "profiles" ADD CONSTRAINT "profiles_username_not_reserved"
  CHECK (NOT public.is_reserved_username("username"));

-- Sign-up through Supabase directly: a reserved (or malformed) username
-- falls back to one made from the email, like a missing one.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  chosen TEXT := lower(NEW.raw_user_meta_data ->> 'username');
BEGIN
  IF chosen IS NULL
     OR chosen !~ '^[a-z][a-z0-9-]{1,28}[a-z0-9]$'
     OR public.is_reserved_username(chosen) THEN
    chosen := public.fallback_username(NEW.email, NEW.id);
  END IF;
  INSERT INTO public.profiles (id, email, username, updated_at)
  VALUES (NEW.id, NEW.email, chosen, now());
  RETURN NEW;
END;
$$;
