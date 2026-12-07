ALTER TABLE public.forum_answers ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.forum_answers(id);
CREATE INDEX IF NOT EXISTS forum_answers_parent_idx ON public.forum_answers(parent_id) WHERE parent_id IS NOT NULL;
COMMENT ON COLUMN public.forum_answers.parent_id IS 'The reply this one responds to (one level deep); null for a direct reply to the question.';