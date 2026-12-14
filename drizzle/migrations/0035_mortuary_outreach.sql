CREATE TABLE public.mortuaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  also_known_as text,
  address text,
  city text,
  zip text,
  region text,
  phone text,
  fax text,
  website text,
  email text,
  standing text NOT NULL DEFAULT 'not_visited' CHECK (standing IN ('not_visited','contacted','visited','interested','partner','declined')),
  notes text,
  contact_note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by uuid
);
CREATE TABLE public.mortuary_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mortuary_id uuid NOT NULL REFERENCES public.mortuaries(id),
  visited_on date NOT NULL,
  met_by text NOT NULL,
  people_met text,
  summary text NOT NULL,
  next_step text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by uuid
);
CREATE TABLE public.mortuary_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mortuary_id uuid NOT NULL REFERENCES public.mortuaries(id),
  name text NOT NULL,
  title text,
  phone text,
  email text,
  notes text,
  card_path text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by uuid
);
CREATE TABLE public.mortuary_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mortuary_id uuid NOT NULL REFERENCES public.mortuaries(id),
  storage_path text NOT NULL,
  caption text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by uuid
);
CREATE INDEX mortuary_visits_mortuary_idx ON public.mortuary_visits (mortuary_id);
CREATE INDEX mortuary_contacts_mortuary_idx ON public.mortuary_contacts (mortuary_id);
CREATE INDEX mortuary_photos_mortuary_idx ON public.mortuary_photos (mortuary_id);

GRANT SELECT, INSERT, UPDATE ON public.mortuaries, public.mortuary_visits, public.mortuary_contacts, public.mortuary_photos TO authenticated;
GRANT ALL ON public.mortuaries, public.mortuary_visits, public.mortuary_contacts, public.mortuary_photos TO service_role;

ALTER TABLE public.mortuaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mortuary_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mortuary_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mortuary_photos ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['mortuaries','mortuary_visits','mortuary_contacts','mortuary_photos'] LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.has_role(auth.uid(),''admin'') OR public.has_role(auth.uid(),''staff''))', t||'_staff_read', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),''admin'') OR public.has_role(auth.uid(),''staff''))', t||'_staff_insert', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),''admin'') OR public.has_role(auth.uid(),''staff'')) WITH CHECK (public.has_role(auth.uid(),''admin'') OR public.has_role(auth.uid(),''staff''))', t||'_staff_update', t);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()', t);
    EXECUTE format('CREATE TRIGGER zzz_audit_row_change AFTER UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row_change()', t);
    EXECUTE format('CREATE TRIGGER zzz_prevent_hard_delete BEFORE DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete()', t);
  END LOOP;
END $$;

CREATE POLICY mortuary_files_staff_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'mortuary-files' AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff')));
CREATE POLICY mortuary_files_staff_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'mortuary-files' AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'staff')));