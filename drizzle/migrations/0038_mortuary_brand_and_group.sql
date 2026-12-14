ALTER TABLE public.mortuaries
  ADD COLUMN IF NOT EXISTS brand text NOT NULL DEFAULT 'texas',
  ADD COLUMN IF NOT EXISTS group_name text;
ALTER TABLE public.mortuaries ADD CONSTRAINT mortuaries_brand_check CHECK (brand IN ('texas','bayer'));
CREATE INDEX IF NOT EXISTS mortuaries_brand_idx ON public.mortuaries (brand) WHERE deleted_at IS NULL;