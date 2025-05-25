/*
  # Add insert policy for notifications

  1. Changes
    - Add policy to allow authenticated users to insert notifications
    - This allows users to send notifications to other users
*/

CREATE POLICY "Users can insert notifications"
  ON notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (true);  -- Allows any authenticated user to insert notifications