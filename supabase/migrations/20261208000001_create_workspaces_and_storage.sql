-- ==============================================================================
-- Parsite Workspaces & Media Storage - Production Migration
-- Covers: Parsave, Efficiency, To-Do Lists, Break Corner, Routine Tracker,
--         Exercise Tracker, Motivation Corner (with Storage Bucket), and Ideas.
-- ==============================================================================

-- 1. Create `app_workspaces` table for synced module state
CREATE TABLE IF NOT EXISTS public.app_workspaces (
    workspace_key TEXT PRIMARY KEY CHECK (workspace_key IN ('parsave', 'motivation', 'ideas')),
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    client_updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_workspaces_updated_at
    ON public.app_workspaces(updated_at DESC);

-- 2. Automatic `updated_at` trigger
CREATE OR REPLACE FUNCTION public.handle_app_workspaces_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_app_workspaces_updated_at ON public.app_workspaces;
CREATE TRIGGER set_app_workspaces_updated_at
    BEFORE UPDATE ON public.app_workspaces
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_app_workspaces_updated_at();

-- 3. Row Level Security on `app_workspaces` (matches personal single-user access)
ALTER TABLE public.app_workspaces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permissive access to app_workspaces" ON public.app_workspaces;
CREATE POLICY "Permissive access to app_workspaces"
    ON public.app_workspaces
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- 4. Supabase Storage Bucket for Motivation Corner Wall Posters & Goal Covers
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'motivation-media',
    'motivation-media',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 5. Storage Object RLS Policies for `motivation-media`
DROP POLICY IF EXISTS "Public read motivation-media" ON storage.objects;
DROP POLICY IF EXISTS "Allow upload to motivation-media" ON storage.objects;
DROP POLICY IF EXISTS "Allow update in motivation-media" ON storage.objects;
DROP POLICY IF EXISTS "Allow delete from motivation-media" ON storage.objects;

CREATE POLICY "Public read motivation-media"
    ON storage.objects
    FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'motivation-media');

CREATE POLICY "Allow upload to motivation-media"
    ON storage.objects
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (bucket_id = 'motivation-media');

CREATE POLICY "Allow update in motivation-media"
    ON storage.objects
    FOR UPDATE
    TO anon, authenticated
    USING (bucket_id = 'motivation-media')
    WITH CHECK (bucket_id = 'motivation-media');

CREATE POLICY "Allow delete from motivation-media"
    ON storage.objects
    FOR DELETE
    TO anon, authenticated
    USING (bucket_id = 'motivation-media');
