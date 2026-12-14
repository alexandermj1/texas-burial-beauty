CREATE TABLE public.mortuary_scan_links (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 token_hash text NOT NULL UNIQUE,
 mortuary_id uuid NOT NULL REFERENCES public.mortuaries(id),
 created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.mortuary_scan_links TO service_role;
ALTER TABLE public.mortuary_scan_links ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER mortuary_scan_links_no_delete BEFORE DELETE ON public.mortuary_scan_links FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER mortuary_scan_links_audit AFTER UPDATE ON public.mortuary_scan_links FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();