-- Run in Supabase SQL Editor AFTER your base pgvector/posts/trends/RPC script.
-- Recreates `profiles` with per-user rows + RLS. Re-run if you already have `profiles` without auth.

DROP TABLE IF EXISTS public.profiles CASCADE;

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('twitter', 'linkedin', 'youtube')),
  handle TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, platform, handle)
);

CREATE INDEX profiles_user_id_idx ON public.profiles (user_id);

-- Auto-assign user_id from the authenticated session (clients insert only platform + handle).
CREATE OR REPLACE FUNCTION public.profiles_set_user_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    NEW.user_id := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_set_user_id ON public.profiles;
CREATE TRIGGER profiles_set_user_id
BEFORE INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.profiles_set_user_id();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own"
ON public.profiles FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Note: the Supabase `service_role` JWT bypasses RLS, so Python jobs can read all profiles and insert posts/trends
-- without extra policies.

-- Posts: logged-in users can read aggregated ingested content. Inserts happen via service_role (scrapers) or admin jobs.
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "posts_select_auth" ON public.posts;
CREATE POLICY "posts_select_auth"
ON public.posts FOR SELECT
TO authenticated
USING (true);

-- Trends: same pattern.
ALTER TABLE public.trends ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "trends_select_auth" ON public.trends;
CREATE POLICY "trends_select_auth"
ON public.trends FOR SELECT
TO authenticated
USING (true);
