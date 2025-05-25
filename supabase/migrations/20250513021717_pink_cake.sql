/*
  # Fix notifications RLS policy

  1. Changes
    - Add policy to allow authenticated users to insert notifications
    - This is required because users need to be able to send notifications to other users
*/

-- Drop existing insert policy if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'notifications' 
    AND policyname = 'Users can insert notifications'
  ) THEN
    DROP POLICY "Users can insert notifications" ON notifications;
  END IF;
END $$;

-- Create new insert policy
CREATE POLICY "Users can insert notifications"
  ON notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (true);  -- Allows any authenticated user to insert notifications