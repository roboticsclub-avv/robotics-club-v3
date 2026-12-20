-- =========================================================================
-- PROJECTS PHOTO MIGRATION & SECURE STORAGE POLICIES
-- Review and run in Supabase SQL Editor (Dashboard -> SQL Editor)
-- =========================================================================

-- 1. Add nullable image_url column to public.projects (preserves all existing rows)
ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 2. Create public storage bucket 'project-images' (5 MB max, JPEG/PNG/WebP only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'project-images',
    'project-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 3. Storage RLS Policies for 'project-images'
-- Public read access for homepage showcase
DROP POLICY IF EXISTS "Public read project images" ON storage.objects;
CREATE POLICY "Public read project images" ON storage.objects
FOR SELECT
USING (bucket_id = 'project-images');

-- Admin / Technical / IT-only upload access
DROP POLICY IF EXISTS "Admin insert project images" ON storage.objects;
CREATE POLICY "Admin insert project images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'project-images'
    AND public.is_it_or_tech_or_admin(auth.uid())
);

-- Admin / Technical / IT-only update access
DROP POLICY IF EXISTS "Admin update project images" ON storage.objects;
CREATE POLICY "Admin update project images" ON storage.objects
FOR UPDATE TO authenticated
USING (
    bucket_id = 'project-images'
    AND public.is_it_or_tech_or_admin(auth.uid())
);

-- Admin / Technical / IT-only delete access
DROP POLICY IF EXISTS "Admin delete project images" ON storage.objects;
CREATE POLICY "Admin delete project images" ON storage.objects
FOR DELETE TO authenticated
USING (
    bucket_id = 'project-images'
    AND public.is_it_or_tech_or_admin(auth.uid())
);
