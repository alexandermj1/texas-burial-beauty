CREATE TABLE public.scam_experience_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  role text NOT NULL CHECK (role IN ('selling','buying','helping')),
  company text CHECK (company IS NULL OR char_length(company) <= 200),
  story text NOT NULL CHECK (char_length(story) BETWEEN 10 AND 5000),
  email text CHECK (email IS NULL OR char_length(email) <= 255),
  consent_publish boolean NOT NULL DEFAULT false,
  deleted_at timestamptz
);

GRANT INSERT ON public.scam_experience_reports TO anon;
GRANT SELECT, INSERT, UPDATE ON public.scam_experience_reports TO authenticated;
GRANT ALL ON public.scam_experience_reports TO service_role;

ALTER TABLE public.scam_experience_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit a scam experience"
ON public.scam_experience_reports FOR INSERT TO anon, authenticated
WITH CHECK (deleted_at IS NULL);

CREATE POLICY "Staff can read scam experiences"
ON public.scam_experience_reports FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'agent'::app_role));

CREATE POLICY "Staff can hide scam experiences"
ON public.scam_experience_reports FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'agent'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'agent'::app_role));