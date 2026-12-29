CREATE TABLE public.price_sheet_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(16), 'hex') CHECK (token ~ '^[0-9a-f]{32}$'),
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
GRANT ALL ON public.price_sheet_links TO service_role;
ALTER TABLE public.price_sheet_links ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.price_sheet_links IS 'Private web links to the mortuary price sheet. Read only by the server; set revoked_at to switch a link off (never delete).';
INSERT INTO public.price_sheet_links (label) VALUES ('Mortuary follow-up emails');