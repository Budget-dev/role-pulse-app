-- Fix: Security Definer View issue - recreate profiles_public with security_invoker
-- This ensures the view uses the caller's permissions rather than bypassing RLS

-- Drop the existing view
DROP VIEW IF EXISTS public.profiles_public;

-- Recreate the view with security_invoker to respect RLS
CREATE VIEW public.profiles_public 
WITH (security_invoker = true) AS
SELECT id, username, created_at
FROM public.profiles;

-- Grant access to the view
GRANT SELECT ON public.profiles_public TO authenticated;

-- Add RLS policy to profiles_public for proper access control
ALTER TABLE public.profiles_public SET (security_invoker = true);