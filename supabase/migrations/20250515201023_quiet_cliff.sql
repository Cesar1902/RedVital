/*
  # Add sender_id to notifications table

  1. Changes
    - Add `sender_id` column to notifications table
    - Update notifications policies to handle sender_id

  2. Security
    - Ensure sender_id is set to the authenticated user's ID when inserting
*/

-- Add sender_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'notifications' AND column_name = 'sender_id'
  ) THEN
    ALTER TABLE notifications ADD COLUMN sender_id uuid REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Drop existing insert policy
DROP POLICY IF EXISTS "Users can insert notifications" ON notifications;

-- Create new insert policy that enforces sender_id
CREATE POLICY "Users can insert notifications"
  ON notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);