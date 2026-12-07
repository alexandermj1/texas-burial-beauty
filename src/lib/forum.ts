// Data access for the public Community Forum. Reads come straight from the
// database (published posts only for visitors); every write goes through the
// community-forum function.
import { supabase } from "@/integrations/supabase/client";

export { FORUM_TOPICS, FORUM_LIMITS, ANONYMOUS_NAME, topicLabel, needsReview } from "../../supabase/functions/community-forum/rules";

export { FORUM_PATH, FORUM_NAME, FORUM_SEO } from "./forumMeta";

export type ForumQuestion = {
  id: string; slug: string; title: string; body: string; author_name: string; topic: string; status: string;
  is_staff: boolean; staff_title: string | null; answer_count: number; staff_answered: boolean; last_activity_at: string; created_at: string;
};
export type ForumAnswer = {
  id: string; question_id: string; parent_id: string | null; body: string; author_name: string; status: string; is_staff: boolean; staff_title: string | null; created_at: string;
};
export type ForumSnapshot = { questions: ForumQuestion[]; answers: Record<string, ForumAnswer[]> };

const QUESTION_COLS = "id, slug, title, body, author_name, topic, status, is_staff, staff_title, answer_count, staff_answered, last_activity_at, created_at";
const ANSWER_COLS = "id, question_id, parent_id, body, author_name, status, is_staff, staff_title, created_at";
export const FORUM_SNAPSHOT_ID = "forum-snapshot";

// Forum posts captured when the site was built. During the build they sit on
// globalThis; in the browser they are read once from the page's HTML, before
// the app replaces it, so a thread shows at once and then refreshes.
const snapshot: ForumSnapshot | null = (() => {
  try {
    const built = (globalThis as { __FORUM_SNAPSHOT__?: ForumSnapshot }).__FORUM_SNAPSHOT__;
    if (built) return built;
    if (typeof document === "undefined") return null;
    const el = document.getElementById(FORUM_SNAPSHOT_ID);
    return el?.textContent ? (JSON.parse(el.textContent) as ForumSnapshot) : null;
  } catch {
    return null;
  }
})();
export const forumSnapshot = () => snapshot;
export const isBuildRender = typeof window === "undefined";

export async function fetchQuestions(): Promise<ForumQuestion[]> {
  const { data, error } = await supabase.from("forum_questions").select(QUESTION_COLS).is("deleted_at", null)
    .order("last_activity_at", { ascending: false }).limit(300);
  if (error) throw error;
  return (data ?? []) as ForumQuestion[];
}

/** Every reply on the forum, grouped by question, for the feed that shows questions with their answers. */
export async function fetchAnswers(): Promise<Record<string, ForumAnswer[]>> {
  const { data, error } = await supabase.from("forum_answers").select(ANSWER_COLS).is("deleted_at", null).order("created_at", { ascending: true }).limit(5000);
  if (error) throw error;
  const grouped: Record<string, ForumAnswer[]> = {};
  for (const a of (data ?? []) as ForumAnswer[]) (grouped[a.question_id] ??= []).push(a);
  return grouped;
}

export async function fetchThread(slug: string): Promise<{ question: ForumQuestion; answers: ForumAnswer[] } | null> {
  const { data: question, error } = await supabase.from("forum_questions").select(QUESTION_COLS).eq("slug", slug).is("deleted_at", null).maybeSingle();
  if (error) throw error;
  if (!question) return null;
  const { data: answers, error: answersError } = await supabase.from("forum_answers").select(ANSWER_COLS).eq("question_id", question.id).is("deleted_at", null)
    .order("created_at", { ascending: true });
  if (answersError) throw answersError;
  return { question: question as ForumQuestion, answers: (answers ?? []) as ForumAnswer[] };
}

/** Answers waiting for approval, with the question they belong to. Staff only (visitors get none). */
export async function fetchPendingAnswers(): Promise<{ id: string; slug: string; title: string }[]> {
  const { data } = await supabase.from("forum_answers").select("id, forum_questions(slug, title)").eq("status", "pending").is("deleted_at", null).limit(50);
  return (data ?? []).flatMap((a: any) => (a.forum_questions ? [{ id: a.id, slug: a.forum_questions.slug, title: a.forum_questions.title }] : []));
}

type ForumResult = { ok: true; status: "published" | "pending" | "hidden"; question?: ForumQuestion; answer?: ForumAnswer };

/** Sends an ask, answer or moderate request; throws an Error carrying the message to show. */
export async function forumRequest(body: Record<string, unknown>): Promise<ForumResult> {
  const { data, error } = await supabase.functions.invoke("community-forum", { body });
  if (error) {
    let message = "Sorry, that could not be posted. Please try again.";
    try {
      const detail = await (error as { context?: Response }).context?.json();
      if (detail?.error) message = detail.error;
    } catch { /* keep the general message */ }
    throw new Error(message);
  }
  if (!data?.ok) throw new Error(data?.error || "Sorry, that could not be posted. Please try again.");
  return data as ForumResult;
}

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Chicago" });
export const forumDate = (iso: string) => DATE.format(new Date(iso));
export const excerpt = (text: string, max = 180) => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? flat.slice(0, max - 1).replace(/\s+\S*$/, "") + "…" : flat;
};
export const answersLabel = (n: number) => (n === 1 ? "1 reply" : `${n} replies`);
/** Staff answers first, then oldest first. */
export const orderAnswers = (answers: ForumAnswer[]) =>
  [...answers].sort((a, b) => Number(b.is_staff) - Number(a.is_staff) || a.created_at.localeCompare(b.created_at));
/** Replies to the question (staff first), each with the replies made to it in the order they were written. */
export const threadAnswers = (answers: ForumAnswer[]) => {
  return orderAnswers(answers.filter((a) => !a.parent_id)).map((a) => ({
    answer: a,
    replies: answers.filter((r) => r.parent_id === a.id).sort((x, y) => x.created_at.localeCompare(y.created_at)),
  }));
};
