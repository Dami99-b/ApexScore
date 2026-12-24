-- The original dump only covered the public schema, so the trigger that creates a profile
-- for each new account was missing. Without it, a fresh database never fills in profiles.

-- Copy everything the sign-up form collects, and take the name from Google accounts too.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  details jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  full_name text := btrim(COALESCE(details ->> 'full_name', details ->> 'name', ''));
BEGIN
  INSERT INTO public.profiles
    (user_id, email, first_name, last_name, institution, department, "position", avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(details ->> 'first_name', NULLIF(split_part(full_name, ' ', 1), '')),
    COALESCE(details ->> 'last_name', NULLIF(btrim(substr(full_name, length(split_part(full_name, ' ', 1)) + 1)), '')),
    details ->> 'institution',
    details ->> 'department',
    details ->> 'position',
    COALESCE(details ->> 'avatar_url', details ->> 'picture')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Only the trigger should run this function, not the public API.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Give a profile to any account created while the trigger was missing.
INSERT INTO public.profiles (user_id, email, first_name, last_name)
SELECT id, email, raw_user_meta_data ->> 'first_name', raw_user_meta_data ->> 'last_name'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;
