-- Fix: Restrict user_roles table so users can only view their own role
-- This prevents reconnaissance attacks where users could identify all admins/reviewers

DROP POLICY IF EXISTS "Users can view all roles" ON public.user_roles;

CREATE POLICY "Users can view own role"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Note: The has_role() security definer function will continue to work
-- because it executes with elevated privileges and bypasses RLS