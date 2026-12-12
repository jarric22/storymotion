-- Reserve "antenna" (the product's name) as a username, alongside the old
-- name. Same list as RESERVED in src/lib/username.ts: keep the two in step.
CREATE OR REPLACE FUNCTION public.is_reserved_username(name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT name = ANY (ARRAY[
    'about', 'account', 'admin', 'antenna', 'api', 'app', 'auth', 'blog', 'dashboard', 'dev', 'edit', 'editor', 'explore', 'help', 'home', 'login', 'logout', 'media', 'new', 'privacy', 'read', 'settings', 'signin', 'signout', 'signup', 'static', 'stories', 'storymotion', 'support', 'terms'
  ])
$$;
