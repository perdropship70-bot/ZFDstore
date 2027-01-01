/*
# Add 'manager' role and configure test Gmail staff accounts

1. Roles updated:
   - profiles.role now allows: 'client' | 'admin' | 'manager' | 'boss'
   - Helper functions is_manager(), is_staff() updated.

2. Test Gmail accounts configured (activated automatically when they sign in via Google OAuth):
   - Boss:    perdropship70@gmail.com
   - Manager: yt_mrx350@gmail.com
   - Admin:   abduxalilovabduraxmon2@gmail.com
*/

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('client', 'admin', 'manager', 'boss'));

CREATE OR REPLACE FUNCTION is_manager()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('manager', 'boss') AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('admin', 'manager', 'boss') AND status = 'active'
  );
$$;

REVOKE EXECUTE ON FUNCTION is_manager(), is_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_manager(), is_staff() TO authenticated;

-- Auto-assign configured roles when those exact Gmail accounts sign in via Google OAuth
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role text := 'client';
  u_email text := lower(COALESCE(NEW.email, ''));
BEGIN
  IF u_email = 'perdropship70@gmail.com' THEN
    assigned_role := 'boss';
  ELSIF u_email = 'yt_mrx350@gmail.com' THEN
    assigned_role := 'manager';
  ELSIF u_email = 'abduxalilovabduraxmon2@gmail.com' THEN
    assigned_role := 'admin';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    u_email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(u_email, '@', 1)),
    assigned_role
  )
  ON CONFLICT (id) DO UPDATE SET
    role = CASE
      WHEN EXCLUDED.email IN ('perdropship70@gmail.com','yt_mrx350@gmail.com','abduxalilovabduraxmon2@gmail.com')
        THEN EXCLUDED.role
      ELSE profiles.role
    END;
  RETURN NEW;
END;
$$;
