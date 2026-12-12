-- Usernames and per-writer story links: storymotion.com/<username>/<slug>.

-- A story's slug is unique per writer, not site-wide.
DROP INDEX "stories_slug_key";
DROP INDEX "stories_author_id_idx";
CREATE UNIQUE INDEX "stories_author_id_slug_key" ON "stories"("author_id", "slug");

-- ---------------------------------------------------------------------------
-- Usernames (hand-written: existing profiles are filled in from their email
-- before the column becomes required)
-- ---------------------------------------------------------------------------

-- A valid username made from an email, for profiles that don't have one:
-- lowercase letters, numbers and hyphens, starting with a letter, 3-30 chars,
-- with part of the user id added so it can't collide.
CREATE OR REPLACE FUNCTION public.fallback_username(email TEXT, user_id UUID)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT left(
    CASE WHEN base ~ '^[a-z]' THEN base ELSE 'writer-' || base END,
    23
  ) || '-' || left(replace(user_id::text, '-', ''), 6)
  FROM (
    SELECT trim(both '-' from regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9]+', '-', 'g')) AS base
  ) b
$$;

ALTER TABLE "profiles" ADD COLUMN "username" TEXT;
UPDATE "profiles" SET "username" = public.fallback_username("email", "id") WHERE "username" IS NULL;
ALTER TABLE "profiles" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "profiles_username_key" ON "profiles"("username");

-- Same rule as src/lib/username.ts (which also keeps app words like "login" free).
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_username_format"
  CHECK ("username" ~ '^[a-z][a-z0-9-]{1,28}[a-z0-9]$');

-- Sign-up passes the chosen username in the account's metadata. If it's
-- missing or malformed (e.g. a future Google sign-in), fall back to one made
-- from the email, which the writer can change later.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  chosen TEXT := lower(NEW.raw_user_meta_data ->> 'username');
BEGIN
  IF chosen IS NULL OR chosen !~ '^[a-z][a-z0-9-]{1,28}[a-z0-9]$' THEN
    chosen := public.fallback_username(NEW.email, NEW.id);
  END IF;
  INSERT INTO public.profiles (id, email, username, updated_at)
  VALUES (NEW.id, NEW.email, chosen, now());
  RETURN NEW;
END;
$$;
