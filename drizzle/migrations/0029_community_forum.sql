CREATE TABLE public.forum_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  author_name text NOT NULL DEFAULT 'Anonymous',
  topic text NOT NULL DEFAULT 'general',
  status text NOT NULL DEFAULT 'published',
  is_staff boolean NOT NULL DEFAULT false,
  staff_user_id uuid,
  staff_title text,
  answer_count integer NOT NULL DEFAULT 0,
  staff_answered boolean NOT NULL DEFAULT false,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by text
);
GRANT SELECT ON public.forum_questions TO anon, authenticated;
GRANT ALL ON public.forum_questions TO service_role;
ALTER TABLE public.forum_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published forum questions" ON public.forum_questions
  FOR SELECT TO anon, authenticated USING (status = 'published' AND deleted_at IS NULL);
CREATE POLICY "Staff can read all forum questions" ON public.forum_questions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE TABLE public.forum_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.forum_questions(id),
  body text NOT NULL,
  author_name text NOT NULL DEFAULT 'Anonymous',
  status text NOT NULL DEFAULT 'published',
  is_staff boolean NOT NULL DEFAULT false,
  staff_user_id uuid,
  staff_title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by text
);
CREATE INDEX forum_answers_question_idx ON public.forum_answers (question_id, created_at);
CREATE INDEX forum_questions_activity_idx ON public.forum_questions (last_activity_at DESC);
GRANT SELECT ON public.forum_answers TO anon, authenticated;
GRANT ALL ON public.forum_answers TO service_role;
ALTER TABLE public.forum_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published forum answers" ON public.forum_answers
  FOR SELECT TO anon, authenticated USING (status = 'published' AND deleted_at IS NULL);
CREATE POLICY "Staff can read all forum answers" ON public.forum_answers
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE TABLE public.forum_post_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX forum_post_log_idx ON public.forum_post_log (ip_hash, created_at DESC);
GRANT ALL ON public.forum_post_log TO service_role;
ALTER TABLE public.forum_post_log ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER zzz_prevent_hard_delete BEFORE DELETE ON public.forum_questions FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER zzz_prevent_hard_delete BEFORE DELETE ON public.forum_answers FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER forum_questions_updated_at BEFORE UPDATE ON public.forum_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER forum_answers_updated_at BEFORE UPDATE ON public.forum_answers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.forum_refresh_question() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.forum_questions q SET
    answer_count = (SELECT count(*) FROM public.forum_answers a WHERE a.question_id = q.id AND a.status = 'published' AND a.deleted_at IS NULL),
    staff_answered = EXISTS (SELECT 1 FROM public.forum_answers a WHERE a.question_id = q.id AND a.status = 'published' AND a.deleted_at IS NULL AND a.is_staff),
    last_activity_at = GREATEST(q.created_at, COALESCE((SELECT max(a.created_at) FROM public.forum_answers a WHERE a.question_id = q.id AND a.status = 'published' AND a.deleted_at IS NULL), q.created_at))
  WHERE q.id = NEW.question_id;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.forum_refresh_question() FROM public, anon, authenticated;
CREATE TRIGGER forum_answers_refresh_question AFTER INSERT OR UPDATE ON public.forum_answers FOR EACH ROW EXECUTE FUNCTION public.forum_refresh_question();

ALTER TABLE public.profiles ADD COLUMN forum_name text, ADD COLUMN forum_title text;
UPDATE public.profiles p SET forum_name = CASE
    WHEN p.id = '8c6be60c-cfea-4f0d-a9de-09a68bc0c0a5' THEN 'Alex M'
    WHEN position(' ' in trim(p.full_name)) > 0 THEN split_part(trim(p.full_name), ' ', 1) || ' ' || left(split_part(trim(p.full_name), ' ', 2), 1)
    ELSE trim(p.full_name) END
WHERE p.full_name IS NOT NULL AND trim(p.full_name) <> ''
  AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role IN ('admin','staff'));