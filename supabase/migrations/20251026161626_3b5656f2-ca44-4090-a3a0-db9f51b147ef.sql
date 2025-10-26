-- Fix: Restrict profile visibility to prevent email scraping
-- Drop the overly permissive policy
DROP POLICY "Users can view all profiles" ON public.profiles;

-- Create a restricted policy: users can only view their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Optional: Allow viewing usernames only (not emails) for social features
-- Create a view that excludes sensitive data
CREATE VIEW public.profiles_public AS
SELECT id, username, created_at
FROM public.profiles;

-- Grant access to the view
GRANT SELECT ON public.profiles_public TO authenticated;