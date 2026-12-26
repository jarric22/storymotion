-- Story links are now antenna.page/@<username>/<slug>, so a username can't
-- clash with a page. What stays reserved are the names that could pass for
-- us, or a site we work with. Same list as RESERVED in src/lib/username.ts:
-- keep the two in step (`npm run lint` checks). No tables change. Nobody
-- had any of these on storymotion-dev or storymotion-prod when this was
-- written.
CREATE OR REPLACE FUNCTION public.is_reserved_username(name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT name = ANY (ARRAY[
    'admin', 'administrator', 'antenna', 'antenna-page', 'billing', 'founder',
    'help', 'legal', 'letsriff', 'mod', 'moderator', 'official', 'press',
    'privacy', 'riff', 'root', 'security', 'staff', 'storymotion', 'substack',
    'support', 'system', 'team'
  ])
$$;
