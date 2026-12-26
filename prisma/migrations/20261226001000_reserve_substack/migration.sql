-- Reserve "substack" (the landing page for Substack writers, /substack) as a
-- username. Same list as RESERVED in src/lib/username.ts: keep the two in
-- step. No tables change; existing usernames are unaffected.
CREATE OR REPLACE FUNCTION public.is_reserved_username(name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT name = ANY (ARRAY[
    'about', 'account', 'admin', 'antenna', 'api', 'app', 'auth', 'blog', 'dashboard', 'dev', 'edit', 'editor', 'embed', 'explore', 'help', 'home', 'import', 'login', 'logout', 'media', 'new', 'privacy', 'read', 'settings', 'signin', 'signout', 'signup', 'static', 'stories', 'storymotion', 'substack', 'support', 'terms'
  ])
$$;
