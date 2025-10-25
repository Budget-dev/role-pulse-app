-- Add status column to frame_entries
CREATE TYPE public.entry_status AS ENUM ('pending', 'approved', 'rejected');

ALTER TABLE public.frame_entries 
ADD COLUMN status public.entry_status NOT NULL DEFAULT 'pending';

-- Update RLS policies for frame_entries to handle new workflow
DROP POLICY IF EXISTS "Users can view own entries" ON public.frame_entries;
DROP POLICY IF EXISTS "Admins can view all entries" ON public.frame_entries;
DROP POLICY IF EXISTS "Users can insert own entries" ON public.frame_entries;
DROP POLICY IF EXISTS "Users can update own entries" ON public.frame_entries;

-- Users can view their own entries (all statuses)
CREATE POLICY "Users can view own entries"
  ON public.frame_entries
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert own entries (always as pending)
CREATE POLICY "Users can insert own entries"
  ON public.frame_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND 
    status = 'pending'
  );

-- Reviewers can view pending entries
CREATE POLICY "Reviewers can view pending entries"
  ON public.frame_entries
  FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'reviewer') AND 
    status = 'pending'
  );

-- Reviewers can update entry status
CREATE POLICY "Reviewers can update entry status"
  ON public.frame_entries
  FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'reviewer') AND 
    status = 'pending'
  );

-- Admins can view all entries
CREATE POLICY "Admins can view all entries"
  ON public.frame_entries
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Admins can update any entry
CREATE POLICY "Admins can update all entries"
  ON public.frame_entries
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Update notification policies for reviewers
DROP POLICY IF EXISTS "Reviewers can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Reviewers can update all notifications" ON public.notifications;

CREATE POLICY "Reviewers can insert notifications"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'reviewer'));

CREATE POLICY "Reviewers can update all notifications"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'reviewer'));