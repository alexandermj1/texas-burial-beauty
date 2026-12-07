// Public Community Forum. Anyone can ask or answer without an account; signed-in
// staff post under their saved forum name and approve or hide posts. Every write
// to the forum tables goes through this function.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import {
  ANONYMOUS_NAME, DEFAULT_STAFF_TITLE, FORUM_LIMITS, answerError, cleanText, isTopic, postsAsStaff, questionError, slugFor, staffForumName, statusForPost,
} from "./rules.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const SITE = "https://texascemeterybrokers.com";
const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(url, serviceKey);

const QUESTION_COLS = "id, slug, title, body, author_name, topic, status, is_staff, staff_title, answer_count, staff_answered, last_activity_at, created_at";
const ANSWER_COLS = "id, question_id, parent_id, body, author_name, status, is_staff, staff_title, created_at";

async function staffFrom(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || token.split(".").length !== 3) return null;
  const { data } = await db.auth.getUser(token);
  const user = data?.user;
  if (!user) return null;
  const { data: roles } = await db.from("user_roles").select("role").eq("user_id", user.id).in("role", ["admin", "staff"]);
  if (!roles?.length) return null;
  const { data: profile } = await db.from("profiles").select("full_name, forum_name, forum_title").eq("id", user.id).maybeSingle();
  return { id: user.id, profile };
}

async function ipHash(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${ip}|${serviceKey.slice(-16)}`));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}

/** Returns an error message when this visitor has posted too often. */
async function rateLimited(hash: string) {
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();
  const count = async (ms: number) =>
    (await db.from("forum_post_log").select("id", { count: "exact", head: true }).eq("ip_hash", hash).gte("created_at", since(ms))).count ?? 0;
  if ((await count(3600e3)) >= FORUM_LIMITS.perHour || (await count(86400e3)) >= FORUM_LIMITS.perDay) return true;
  await db.from("forum_post_log").insert({ ip_hash: hash });
  return false;
}

async function tellStaff(title: string, body: string, link: string, sourceId: string) {
  try {
    const { data: roles } = await db.from("user_roles").select("user_id").in("role", ["admin", "staff"]);
    const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
    if (ids.length) {
      await db.from("user_notifications").insert(ids.map((user_id) => ({ user_id, title, body: body.slice(0, 240), link_url: link, source_type: "forum_post", source_id: sourceId })));
    }
  } catch (e) {
    console.error("forum notification failed", e);
  }
}

/** Saves the name and title a staff member chose to show, and returns what to display. */
async function staffIdentity(staff: NonNullable<Awaited<ReturnType<typeof staffFrom>>>, body: Record<string, unknown>) {
  const wantedName = cleanText(body.staffName, FORUM_LIMITS.nameMax);
  const wantedTitle = cleanText(body.staffTitle, 60);
  const patch: Record<string, string> = {};
  if (wantedName && wantedName !== staff.profile?.forum_name) patch.forum_name = wantedName;
  if (wantedTitle && wantedTitle !== staff.profile?.forum_title) patch.forum_title = wantedTitle;
  if (Object.keys(patch).length) await db.from("profiles").update(patch).eq("id", staff.id);
  return {
    name: staffForumName(wantedName || staff.profile?.forum_name, staff.profile?.full_name),
    title: wantedTitle || cleanText(staff.profile?.forum_title, 60) || DEFAULT_STAFF_TITLE,
  };
}

async function sitemap() {
  const { data } = await db.from("forum_questions").select("slug, last_activity_at").eq("status", "published").is("deleted_at", null)
    .order("last_activity_at", { ascending: false }).limit(5000);
  const rows = [{ loc: `${SITE}/community`, lastmod: data?.[0]?.last_activity_at }, ...(data ?? []).map((q) => ({ loc: `${SITE}/community/${q.slug}`, lastmod: q.last_activity_at }))];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    rows.map((r) => `  <url><loc>${r.loc}</loc>${r.lastmod ? `<lastmod>${String(r.lastmod).slice(0, 10)}</lastmod>` : ""}</url>`).join("\n") + `\n</urlset>\n`;
  return new Response(xml, { headers: { ...cors, "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method === "GET") return sitemap();
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const action = String(body.action || "");

  try {
    const staff = await staffFrom(req);

    if (action === "moderate") {
      if (!staff) return json({ error: "Staff only" }, 403);
      const table = body.kind === "answer" ? "forum_answers" : body.kind === "question" ? "forum_questions" : null;
      const status = String(body.status);
      if (!table || !["published", "hidden"].includes(status) || typeof body.id !== "string") return json({ error: "Invalid request" }, 400);
      const { data, error } = await db.from(table).update({ status }).eq("id", body.id).select("id, status").maybeSingle();
      if (error || !data) return json({ error: "Post not found" }, 404);
      return json({ ok: true, status: data.status });
    }

    if (action !== "ask" && action !== "answer") return json({ error: "Unknown action" }, 400);

    // A hidden field real visitors never fill in; bots do. Pretend it worked.
    if (!staff && cleanText(body.website, 200)) return json({ ok: true, status: "pending" });
    if (!staff && (await rateLimited(await ipHash(req)))) {
      return json({ error: "You have posted several times in a short while. Please try again later, or call us on (214) 230-4740." }, 429);
    }

    // Staff may switch the staff mark off and post under a plain name, like any member.
    const marked = postsAsStaff(!!staff, body.asStaff);
    const identity = marked ? await staffIdentity(staff!, body) : null;
    const author_name = identity?.name ?? (cleanText(body.name, FORUM_LIMITS.nameMax) || ANONYMOUS_NAME);
    const staffCols = marked ? { is_staff: true, staff_user_id: staff!.id, staff_title: identity!.title } : {};

    if (action === "ask") {
      const title = cleanText(body.title, FORUM_LIMITS.titleMax + 60).replace(/\s+/g, " ");
      const text = cleanText(body.body, FORUM_LIMITS.bodyMax + 1);
      const problem = questionError(title, text);
      if (problem) return json({ error: problem }, 400);
      const status = statusForPost(!!staff, title, text, author_name);
      const base = slugFor(title);
      for (let i = 0; i < 6; i++) {
        const slug = i === 0 ? base : `${base}-${crypto.randomUUID().slice(0, 4)}`;
        const { data, error } = await db.from("forum_questions")
          .insert({ slug, title, body: text, author_name, topic: isTopic(body.topic) ? body.topic : "general", status, ...staffCols })
          .select(QUESTION_COLS).single();
        if (data) {
          if (!staff) await tellStaff(status === "pending" ? "Forum question awaiting approval" : "New forum question", title, `/community/${slug}`, data.id);
          return json({ ok: true, status, question: data });
        }
        if (error?.code !== "23505") throw error;
      }
      throw new Error("could not create a unique address");
    }

    const text = cleanText(body.body, FORUM_LIMITS.bodyMax + 1);
    const problem = answerError(text) ?? (text.length > FORUM_LIMITS.bodyMax ? "Please shorten your answer." : null);
    if (problem) return json({ error: problem }, 400);
    const { data: question } = await db.from("forum_questions").select("id, slug, title, status, deleted_at").eq("id", String(body.questionId || "")).maybeSingle();
    if (!question || question.deleted_at || (question.status !== "published" && !staff)) return json({ error: "That question is no longer open." }, 404);
    const status = statusForPost(!!staff, text, author_name);
    // A reply to a reply sits one level deep: replying to a nested reply joins its parent's thread.
    let parent_id: string | null = null;
    if (typeof body.parentId === "string" && body.parentId) {
      const { data: parent } = await db.from("forum_answers").select("id, parent_id, question_id, deleted_at").eq("id", body.parentId).maybeSingle();
      if (!parent || parent.deleted_at || parent.question_id !== question.id) return json({ error: "That reply is no longer there." }, 404);
      parent_id = parent.parent_id ?? parent.id;
    }
    const { data, error } = await db.from("forum_answers").insert({ question_id: question.id, parent_id, body: text, author_name, status, ...staffCols }).select(ANSWER_COLS).single();
    if (error) throw error;
    if (!staff) await tellStaff(status === "pending" ? "Forum answer awaiting approval" : "New forum answer", `On: ${question.title}`, `/community/${question.slug}`, data.id);
    return json({ ok: true, status, answer: data });
  } catch (e) {
    console.error("community-forum error", e);
    return json({ error: "Sorry, that could not be posted. Please try again." }, 500);
  }
});
