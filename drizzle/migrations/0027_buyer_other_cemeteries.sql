ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS other_cemeteries text[] NOT NULL DEFAULT '{}'::text[];

COMMENT ON COLUMN public.contact_submissions.other_cemeteries IS
  'Further cemeteries a buyer selected on the form, after the first one stored in cemetery.';