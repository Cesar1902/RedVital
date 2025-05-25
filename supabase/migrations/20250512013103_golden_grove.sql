/*
  # Add disponible column to profiles table

  1. Changes
    - Add `disponible` boolean column to profiles table with default value true
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'disponible'
  ) THEN
    ALTER TABLE profiles ADD COLUMN disponible boolean DEFAULT true;
  END IF;
END $$;