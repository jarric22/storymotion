-- "stories" is now a top-level page (Your stories, /stories), so it can't
-- be a username: a writer named "stories" would shadow it. Same list as
-- src/lib/username.ts. No tables change; existing usernames are unaffected
-- (none is "stories").
CREATE OR REPLACE FUNCTION public.is_reserved_username(name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT name = ANY (ARRAY[
    'about', 'account', 'admin', 'api', 'app', 'auth', 'blog', 'dashboard', 'dev', 'edit', 'editor', 'explore', 'help', 'home', 'login', 'logout', 'media', 'new', 'privacy', 'read', 'settings', 'signin', 'signout', 'signup', 'static', 'stories', 'storymotion', 'support', 'terms'
  ])
$$;
