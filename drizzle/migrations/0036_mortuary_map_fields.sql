ALTER TABLE public.mortuaries
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS location_precision text,
  ADD COLUMN IF NOT EXISTS metro text,
  ADD COLUMN IF NOT EXISTS owner_contact text,
  ADD COLUMN IF NOT EXISTS named_staff text,
  ADD COLUMN IF NOT EXISTS email2 text,
  ADD COLUMN IF NOT EXISTS email_status text,
  ADD COLUMN IF NOT EXISTS flags text,
  ADD COLUMN IF NOT EXISTS research_notes text,
  ADD COLUMN IF NOT EXISTS source text;
CREATE INDEX IF NOT EXISTS mortuaries_metro_idx ON public.mortuaries (metro) WHERE deleted_at IS NULL;