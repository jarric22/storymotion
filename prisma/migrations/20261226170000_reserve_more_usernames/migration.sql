-- Reserve more usernames: pages most sites end up with, the places writers
-- come from (beehiiv, wordpress…), and "reel", which was a page until now.
-- Same list as RESERVED in src/lib/username.ts: keep the two in step
-- (`npm run lint` checks). No tables change. Nobody had any of these on
-- storymotion-dev or storymotion-prod when this was written.
CREATE OR REPLACE FUNCTION public.is_reserved_username(name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT name = ANY (ARRAY[
    'about', 'account', 'admin', 'affiliates', 'analytics', 'android',
    'antenna', 'api', 'app', 'auth', 'authors', 'beehiiv', 'beta', 'billing',
    'blog', 'bluesky', 'brand', 'buttondown', 'careers', 'changelog',
    'collections', 'community', 'company', 'contact', 'convertkit', 'cookies',
    'dashboard', 'demo', 'dev', 'discover', 'docs', 'download', 'edit',
    'editor', 'embed', 'events', 'examples', 'explore', 'facebook', 'faq',
    'featured', 'features', 'feedback', 'founder', 'gallery', 'ghost',
    'google', 'growth', 'guide', 'guides', 'help', 'home', 'import', 'inbox',
    'instagram', 'invite', 'ios', 'jobs', 'join', 'learn', 'legal', 'library',
    'link', 'linkedin', 'links', 'login', 'logout', 'mailchimp', 'media',
    'medium', 'music', 'new', 'newsletter', 'notifications', 'official',
    'onboarding', 'partners', 'patreon', 'photos', 'pitch', 'plans',
    'premium', 'press', 'pricing', 'privacy', 'pro', 'profile', 'profiles',
    'publications', 'read', 'readers', 'reel', 'reels', 'refer', 'register',
    'reset', 'riff', 'root', 'search', 'security', 'settings', 'share',
    'shop', 'signin', 'signout', 'signup', 'spotify', 'squarespace', 'staff',
    'static', 'stats', 'status', 'store', 'stories', 'story', 'storymotion',
    'substack', 'support', 'team', 'templates', 'terms', 'threads', 'tiktok',
    'tumblr', 'twitter', 'updates', 'upgrade', 'user', 'username', 'users',
    'verify', 'video', 'videos', 'webflow', 'welcome', 'wordpress', 'writers',
    'www', 'youtube'
  ])
$$;
