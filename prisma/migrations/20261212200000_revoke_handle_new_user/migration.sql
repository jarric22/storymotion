-- Security: the sign-up trigger's function isn't an API. Supabase exposes
-- functions in `public` through /rest/v1/rpc, and `handle_new_user` runs as
-- SECURITY DEFINER, so anyone could try to call it there (it fails outside a
-- trigger, but it shouldn't be reachable at all). Firing the trigger on
-- `auth.users` doesn't need EXECUTE, so sign-up is unchanged.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
