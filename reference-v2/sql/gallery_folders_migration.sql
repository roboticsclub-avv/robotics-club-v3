-- =========================================================================
-- GALLERY PHOTO FOLDERS MIGRATION
-- Safe, non-destructive script (no DROP statements)
-- Run in Supabase Dashboard -> SQL Editor
-- =========================================================================

-- 1. Add nullable JSONB 'photos' column to store an array of photo URLs per album/folder
--    (Preserves all existing single-photo rows; 'url' continues to act as the cover image)
ALTER TABLE public.gallery
ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb;

-- 2. Ensure the public 'gallery' storage bucket exists (10 MB max per photo)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'gallery',
    'gallery',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

-- 3. Ensure Storage RLS policies exist for the 'gallery' bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Access'
  ) THEN
    CREATE POLICY "Public Access" ON storage.objects
    FOR SELECT USING (bucket_id = 'gallery');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth Uploads'
  ) THEN
    CREATE POLICY "Auth Uploads" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'gallery' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth Updates'
  ) THEN
    CREATE POLICY "Auth Updates" ON storage.objects
    FOR UPDATE USING (bucket_id = 'gallery' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Auth Deletes'
  ) THEN
    CREATE POLICY "Auth Deletes" ON storage.objects
    FOR DELETE USING (bucket_id = 'gallery' AND auth.role() = 'authenticated');
  END IF;
END $$;

-- 4. Refresh PostgREST schema cache so the new 'photos' column is immediately available
NOTIFY pgrst, 'reload schema';

