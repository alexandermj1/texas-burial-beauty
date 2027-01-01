import { safeUploadType } from "../_shared/safeOutput.ts";
import { BUYER_FORWARD_FROM, BUYER_FORWARD_TO, BUYER_SOURCES, buyerForwardHtml, buyerForwardSubject, isBuyerRecord } from "../_shared/buyerForward.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";
import { isInternalCall } from "../_shared/internal-auth.ts";
import { CAMPAIGN_EXCLUDED, EMAIL_RECORDS_FROM, emailCreatesRecord, campaignParticipants, excludeOutboundCampaign, isOurAddress } from "./outboundCampaign.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GMAIL_GATEWAY = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const TARGET_MAILBOX = "info@texascemeterybrokers.com";
const TARGET_GMAIL_KEY_ENV = "GOOGLE_MAIL_API_KEY_1";
// Include Sent folder so we know which submissions we've already replied to.
// Drafts stay excluded.
const DEFAULT_QUERY = "-in:draft";
const FETCH_BATCH_SIZE = 10;

const BodySchema = z.object({
  campaignCleanupLimit: z.number().int().min(0).max(100).optional().default(25),
  pageToken: z.string().min(1).max(500).optional(),
  maxResults: z.number().int().min(1).max(500).optional().default(100),
  query: z.string().max(500).optional().default(DEFAULT_QUERY),
  attachmentBackfillLimit: z.number().int().min(0).max(150).optional().default(25),
  threadBackfillLimit: z.number().int().min(0).max(2000).optional().default(400),
  maxThreadsPerSync: z.number().int().min(0).max(2000).optional().default(400),
});

let cachedGmailKeys: string[] | null = null;

interface GmailHeader { name: string; value: string }
interface GmailPart { partId?: string; mimeType: string; filename?: string; body: { data?: string; size?: number; attachmentId?: string }; parts?: GmailPart[] }

interface AttachmentRef { partId: string; filename: string; mimeType: string; attachmentId: string; size: number }

function collectAttachments(payload?: { parts?: GmailPart[]; filename?: string; body?: { attachmentId?: string }; mimeType?: string; partId?: string }): AttachmentRef[] {
  const out: AttachmentRef[] = [];
  const walk = (part?: any, path = "0") => {
    if (!part) return;
    const id = part.partId ?? path;
    if (part.filename && part.body?.attachmentId) {
      out.push({
        partId: id,
        filename: String(part.filename),
        mimeType: String(part.mimeType || "application/octet-stream"),
        attachmentId: String(part.body.attachmentId),
        size: Number(part.body.size || 0),
      });
    }
    if (part.parts) part.parts.forEach((p: any, i: number) => walk(p, `${id}.${i}`));
  };
  walk(payload);
  return out;
}


interface GmailMessage {
  id: string;
  threadId: string;
  snippet?: string;
  internalDate?: string;
  labelIds?: string[];
  payload?: { headers?: GmailHeader[]; mimeType?: string; body?: { data?: string }; parts?: GmailPart[] };
}

interface SubmissionLite {
  id: string;
  name: string | null;
  email: string | null;
  source: string | null;
  cemetery: string | null;
  message: string | null;
  created_at: string;
}

function header(headers: GmailHeader[], name: string): string {
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function parseFromHeader(from: string): { email: string; name: string | null } {
  const match = from.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) return { name: match[1].trim().replace(/^"|"$/g, "") || null, email: match[2].toLowerCase().trim() };

  const emailMatch = from.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (emailMatch) return { email: emailMatch[0].toLowerCase(), name: from.replace(emailMatch[0], "").trim() || null };

  return { email: from.toLowerCase().trim() || "unknown@unknown.local", name: null };
}

function decodeBase64Url(data: string): string {
  const padded = data.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(data.length / 4) * 4, "=");
  try {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function extractBody(payload: GmailMessage["payload"]): { text: string; html: string } {
  let text = "";
  let html = "";

  const walk = (part?: { mimeType?: string; body?: { data?: string }; parts?: GmailPart[] }) => {
    if (!part) return;
    if (part.body?.data) {
      const decoded = decodeBase64Url(part.body.data);
      if (part.mimeType === "text/plain" && !text) text = decoded;
      if (part.mimeType === "text/html" && !html) html = decoded;
    }
    if (part.parts) part.parts.forEach(walk);
  };

  walk(payload);
  return { text: text || (html ? stripHtml(html) : ""), html };
}

function normName(s: string | null | undefined): string {
  return (s ?? "").toLowerCase().replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

function fuzzyNameMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const ta = new Set(a.split(" ").filter((t) => t.length >= 3));
  const tb = b.split(" ").filter((t) => t.length >= 3);
  let hits = 0;
  for (const t of tb) if (ta.has(t)) hits++;
  return hits >= 2;
}

function matchSubmission(
  fromEmail: string,
  fromName: string | null,
  submissions: SubmissionLite[],
): { id: string; confidence: "high" | "medium" | "low" } | null {
  const byEmail = submissions.find((s) => (s.email ?? "").toLowerCase() === fromEmail);
  if (byEmail) return { id: byEmail.id, confidence: "high" };

  if (fromName) {
    const byName = submissions.find((s) => fuzzyNameMatch(normName(fromName), normName(s.name)));
    if (byName) return { id: byName.id, confidence: "medium" };
  }

  const local = fromEmail.split("@")[0]?.replace(/[._-]+/g, " ") ?? "";
  if (local.length >= 5) {
    const byLocal = submissions.find((s) => fuzzyNameMatch(normName(local), normName(s.name)));
    if (byLocal) return { id: byLocal.id, confidence: "low" };
  }

  return null;
}

const normEmail = (e?: string | null) => (e ? e.trim().toLowerCase() : null);
const normPhone = (p?: string | null) => (p ? p.replace(/\D/g, "") : null);

async function findOrCreateCustomerProfileForSubmission(admin: any, submissionId: string): Promise<string | null> {
  const { data: sub, error: subErr } = await admin
    .from("contact_submissions")
    .select("id, customer_profile_id, name, email, phone, customer_kind, source, created_at")
    .eq("id", submissionId)
    .maybeSingle();

  if (subErr) {
    console.warn("customer profile lookup failed", subErr.message);
    return null;
  }
  if (!sub) return null;
  if (sub.customer_profile_id) return sub.customer_profile_id;

  const email = normEmail(sub.email);
  const phone = normPhone(sub.phone);
  let profileId: string | null = null;

  if (email) {
    const { data: primary } = await admin
      .from("customer_profiles")
      .select("id")
      .ilike("primary_email", email)
      .limit(1)
      .maybeSingle();
    profileId = primary?.id ?? null;

    if (!profileId) {
      const { data: alt } = await admin
        .from("customer_profiles")
        .select("id")
        .contains("alt_emails", [email])
        .limit(1)
        .maybeSingle();
      profileId = alt?.id ?? null;
    }
  }

  if (!profileId && phone) {
    const { data: byPhone } = await admin
      .from("customer_profiles")
      .select("id")
      .eq("primary_phone", phone)
      .limit(1)
      .maybeSingle();
    profileId = byPhone?.id ?? null;
  }

  if (!profileId) {
    const { data: created, error: createErr } = await admin
      .from("customer_profiles")
      .insert({
        primary_name: sub.name,
        primary_email: sub.email,
        primary_phone: phone || sub.phone,
        customer_kind: sub.customer_kind ?? sub.source,
        state_focus: "TX",
        last_interaction_at: sub.created_at,
      })
      .select("id")
      .single();

    if (createErr || !created) {
      console.warn("customer profile create failed", createErr?.message);
      return null;
    }
    profileId = created.id;
  }

  const { error: linkErr } = await admin
    .from("contact_submissions")
    .update({ customer_profile_id: profileId })
    .eq("id", submissionId);
  if (linkErr) console.warn("submission profile link failed", linkErr.message);

  await admin
    .from("email_messages")
    .update({ customer_profile_id: profileId })
    .eq("matched_submission_id", submissionId)
    .is("customer_profile_id", null);

  return profileId;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    let body: z.infer<typeof BodySchema>;
    try {
      const rawBody = await req.text();
      const parsed = BodySchema.safeParse(rawBody ? JSON.parse(rawBody) : {});
      if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
      body = parsed.data;
    } catch {
      return json({ error: "Invalid JSON body" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableKey) return json({ error: "LOVABLE_API_KEY is not configured" }, 500);
    let gmailKeys = cachedGmailKeys;
    if (!gmailKeys) {
      const targetKey = Deno.env.get(TARGET_GMAIL_KEY_ENV);
      if (targetKey) {
        // The info@ mailbox is the explicitly linked second Gmail connector.
        // Avoid repeated /profile probes here because they were exhausting
        // Gmail's user-rate limit and causing the submissions drawer to error.
        gmailKeys = [targetKey];
      } else {
        // Fallback for future connector changes: discover the matching mailbox
        // once per warm function instance, then cache it.
        const allKeys: string[] = [];
        const seenKeys = new Set<string>();
        const pushKey = (v?: string | null) => { if (v && !seenKeys.has(v)) { seenKeys.add(v); allKeys.push(v); } };
        pushKey(Deno.env.get("GOOGLE_MAIL_API_KEY"));
        for (let i = 1; i <= 9; i++) pushKey(Deno.env.get(`GOOGLE_MAIL_API_KEY_${i}`));
        if (allKeys.length === 0) return json({ error: "No Gmail connector keys configured" }, 500);

        const filteredKeys: string[] = [];
        for (const k of allKeys) {
          try {
            const r = await fetch(`${GMAIL_GATEWAY}/users/me/profile`, { headers: gmailHeaders(lovableKey, k) });
            if (!r.ok) continue;
            const j = await r.json();
            if (String(j.emailAddress || "").toLowerCase() === TARGET_MAILBOX) filteredKeys.push(k);
          } catch { /* skip */ }
        }
        gmailKeys = filteredKeys;
      }
      cachedGmailKeys = gmailKeys;
    }
    if (gmailKeys.length === 0) return json({ error: `No Gmail connector linked for ${TARGET_MAILBOX}` }, 500);

    // The internal automation (service-role key) reads the inbox on a timer so buyer
    // replies are copied to the owners without waiting for someone to open the admin panel.
    if (!isInternalCall(req)) {
      const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
      const { data: { user }, error: userErr } = await userClient.auth.getUser();
      if (userErr || !user) return json({ error: "Unauthorized" }, 401);

      const { data: roleData } = await userClient
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .in("role", ["admin", "staff"]);
      if (!roleData?.length) return json({ error: "Admin or staff only" }, 403);
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: submissions } = await admin
      .from("contact_submissions")
      .select("id, name, email, source, cemetery, message, created_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1000);
    const subs: SubmissionLite[] = (submissions ?? []) as SubmissionLite[];

    // Aggregate counters across mailboxes.
    let totalPageSize = 0;
    let totalAlreadyCached = 0;
    let totalNewlySynced = 0;
    let totalRematched = 0;
    let totalBayerCreated = 0;
    let totalAutoCreated = 0;
    let marketingHidden = 0;
    let lastNextPageToken: string | null = null;
    let aggregateResultSize = 0;

    for (const gmailKey of gmailKeys) {
    // Complete Gmail threads, not the order of a mailbox page, determine who
    // initiated a conversation. Share these reads with thread expansion below.
    const threadCache = new Map<string, Promise<GmailMessage[] | null>>();
    const campaignCache = new Map<string, Promise<boolean | null>>();
    const loadThread = (tid: string): Promise<GmailMessage[] | null> => {
      const cached = threadCache.get(tid);
      if (cached) return cached;
      if (threadCache.size >= 100) return Promise.resolve(null);
      const task = (async () => {
        try {
          const response = await fetch(`${GMAIL_GATEWAY}/users/me/threads/${tid}?format=full`, {
            headers: gmailHeaders(lovableKey, gmailKey),
          });
          if (!response.ok) {
            console.warn(`Campaign thread read failed: ${response.status}`);
            return null;
          }
          const thread = await response.json() as { messages?: GmailMessage[] };
          return thread.messages?.length ? thread.messages : null;
        } catch { return null; }
      })();
      threadCache.set(tid, task);
      return task;
    };
    const campaignStatus = (tid: string | null): Promise<boolean | null> => {
      if (!tid) return Promise.resolve(null);
      const cached = campaignCache.get(tid);
      if (cached) return cached;
      const task = (async () => {
        const { data: excluded, error: exclusionError } = await admin.from("email_messages")
          .select("id").eq("gmail_thread_id", tid).eq("match_confidence", CAMPAIGN_EXCLUDED).limit(1);
        if (exclusionError) return null;
        if (excluded?.length) return true;
        const messages = await loadThread(tid);
        if (!messages) return null; // Unknown origin: defer promotion, never guess.
        const timeline = messages.map(message => {
          const headers = message.payload?.headers ?? [];
          const from = parseFromHeader(header(headers, "From")).email;
          return { from, to: header(headers, "To"), at: Number(message.internalDate ?? NaN) };
        });
        const addresses = campaignParticipants(timeline);
        // Vacation responders sometimes create a new Gmail thread without
        // References. Link only explicit auto-replies with the same reply
        // subject and recipient to a separately verified outbound campaign.
        let automaticCampaign = false;
        const first = [...messages].sort((a, b) => Number(a.internalDate) - Number(b.internalDate))[0];
        const firstHeaders = first?.payload?.headers ?? [];
        const autoSubmitted = header(firstHeaders, "Auto-Submitted").toLowerCase();
        const subject = header(firstHeaders, "Subject").match(/\b(?:re|fwd?|automatic reply|auto(?:matic)?[- ]response):\s*(.+)$/i)?.[1]?.trim();
        if (["auto-replied", "auto-generated"].includes(autoSubmitted) && subject && first) {
          const sender = parseFromHeader(header(firstHeaders, "From")).email;
          const { data: related, error } = await admin.from("email_messages")
            .select("gmail_thread_id,from_email,subject").ilike("to_email", `%${sender}%`)
            .lte("received_at", new Date(Number(first.internalDate)).toISOString())
            .order("received_at", { ascending: false }).limit(30);
          if (error) return null;
          for (const mail of related ?? []) {
            const relatedSubject = (mail.subject ?? "").replace(/^(?:(?:re|fwd?):\s*)+/i, "").trim();
            if (mail.gmail_thread_id === tid || !isOurAddress(mail.from_email ?? "") || relatedSubject.toLowerCase() !== subject.toLowerCase()) continue;
            const status = await campaignStatus(mail.gmail_thread_id);
            if (status === null) return null;
            if (status) { automaticCampaign = true; break; }
          }
          // The original sent message may not yet be cached. Look it up in
          // Gmail, requiring the same recipient and exact subject afterward.
          if (!automaticCampaign) {
            const escapedSubject = subject.replace(/["\\]/g, " ");
            const query = new URLSearchParams({ maxResults: "10", q: `in:sent to:${sender} subject:"${escapedSubject}"` });
            const response = await fetch(`${GMAIL_GATEWAY}/users/me/messages?${query}`, { headers: gmailHeaders(lovableKey, gmailKey) });
            if (!response.ok) return null;
            const found = await response.json() as { messages?: { threadId: string }[] };
            for (const candidate of found.messages ?? []) {
              if (candidate.threadId === tid) continue;
              const candidateMessages = await loadThread(candidate.threadId);
              if (!candidateMessages) return null;
              const candidateFirst = [...candidateMessages].sort((a, b) => Number(a.internalDate) - Number(b.internalDate))[0];
              const candidateHeaders = candidateFirst?.payload?.headers ?? [];
              if (header(candidateHeaders, "Subject").trim().toLowerCase() !== subject.toLowerCase()) continue;
              if (await campaignStatus(candidate.threadId) === true) { automaticCampaign = true; break; }
            }
          }
        }
        if (!automaticCampaign && !excludeOutboundCampaign(timeline)) return false;
        const { data: prior, error } = await admin.from("contact_submissions")
          .select("created_at, source, inquiry_channel, customer_kind, cemetery").in("email", [...addresses]).is("deleted_at", null);
        if (error) return null;
        // A form or staff record for this person, whenever it was made, means
        // the thread is customer correspondence; only email-made records are dated.
        const priorDates = (prior ?? []).map((sub: any) =>
          sub.source === "contact" && sub.inquiry_channel === "email_inbound" && !sub.customer_kind && !sub.cemetery
            ? Date.parse(sub.created_at) : 0);
        const excludedCampaign = automaticCampaign
          ? !priorDates.some((at: number) => at < Number(first?.internalDate ?? NaN))
          : excludeOutboundCampaign(timeline, priorDates);
        if (excludedCampaign) {
          const { error: updateError } = await admin.from("email_messages")
            .update({ matched_submission_id: null, match_confidence: CAMPAIGN_EXCLUDED }).eq("gmail_thread_id", tid);
          if (updateError) return null;
        }
        return excludedCampaign;
      })();
      campaignCache.set(tid, task);
      return task;
    };

    // Reversible cleanup of email-only records already made from this outreach.
    // Forms, seller/buyer records and records with another inbound chain survive.
    const { data: cleanup } = await admin.from("contact_submissions")
      .select("id, source_email_id").eq("source", "contact").eq("inquiry_channel", "email_inbound")
      .is("deleted_at", null).is("customer_kind", null).is("cemetery", null)
      // Owner: email-made records from before this date stay as they are.
      .gte("created_at", "2026-11-25T00:00:00.000Z").order("created_at", { ascending: false })
      .limit(body.campaignCleanupLimit);
    for (const sub of cleanup ?? []) {
      const { data: origin } = await admin.from("email_messages").select("gmail_thread_id")
        .eq("id", sub.source_email_id).maybeSingle();
      const tid = origin?.gmail_thread_id;
      if (!tid) continue;
      // Check before campaignStatus detaches this thread's links.
      const { data: otherMail, error: otherError } = await admin.from("email_messages")
        .select("from_email,gmail_thread_id").eq("matched_submission_id", sub.id).neq("gmail_thread_id", tid).is("deleted_at", null);
      if (otherError) continue;
      if (await campaignStatus(tid) !== true) continue;
      let hasGenuineInbound = false;
      for (const mail of otherMail ?? []) {
        if (!isOurAddress(mail.from_email ?? "") && await campaignStatus(mail.gmail_thread_id) !== true) {
          hasGenuineInbound = true;
          break;
        }
      }
      if (hasGenuineInbound) continue;
      const { data: hidden, error } = await admin.from("contact_submissions")
        .update({ deleted_at: new Date().toISOString(), deleted_by: user.id })
        .eq("id", sub.id).eq("source", "contact").eq("inquiry_channel", "email_inbound")
        .eq("source_email_id", sub.source_email_id).is("deleted_at", null).select("id");
      if (error) throw new Error(`Marketing exclusion failed: ${error.message}`);
      if (hidden?.length) {
        marketingHidden++;
        const index = subs.findIndex(item => item.id === sub.id);
        if (index >= 0) subs.splice(index, 1);
      }
    }
    const params = new URLSearchParams({ maxResults: String(body.maxResults), q: body.query });
    if (body.pageToken) params.set("pageToken", body.pageToken);

    const listRes = await fetch(`${GMAIL_GATEWAY}/users/me/messages?${params.toString()}`, {
      headers: gmailHeaders(lovableKey, gmailKey),
    });

    if (!listRes.ok) {
      const t = await listRes.text();
      if (listRes.status === 429) {
        return json({
          ok: false,
          rateLimited: true,
          error: "Gmail is temporarily rate-limiting inbox sync. Wait about 1 minute and refresh again.",
          details: t,
        });
      }
      return json({ error: `Gmail list failed: ${listRes.status} ${t}` }, 502);
    }

    const listData = await listRes.json();
    const messages: { id: string; threadId?: string }[] = listData.messages ?? [];
    const ids = messages.map((m) => m.id).filter(Boolean);

    const { data: existing } = await admin
      .from("email_messages")
      .select("id, gmail_message_id, gmail_thread_id, from_email, from_name, to_email, matched_submission_id, match_confidence")
      .in("gmail_message_id", ids.length ? ids : ["__none__"]);

    const existingIds = new Set((existing ?? []).map((r: any) => r.gmail_message_id));
    const newIds = ids.filter((id) => !existingIds.has(id));

    const INTERNAL_DOMAINS_REMATCH = ["texascemeterybrokers.com", "bayercemeterybrokers.com"];
    const isInternalRematch = (e: string) =>
      INTERNAL_DOMAINS_REMATCH.some((d) => (e || "").toLowerCase().endsWith("@" + d)) || ["texascemeterybrokers@gmail.com"].includes((e || "").toLowerCase().trim());
    let rematchedCount = 0;
    for (const row of (existing ?? []) as any[]) {
      if (row.matched_submission_id) continue;
      if (row.match_confidence === "excluded" || row.match_confidence === CAMPAIGN_EXCLUDED) continue;
      if (await campaignStatus(row.gmail_thread_id) !== false) continue;
      const outgoing = isInternalRematch(row.from_email ?? "");
      const matchEmail = outgoing ? parseFromHeader(row.to_email ?? "").email : (row.from_email ?? "");
      const matchName = outgoing ? parseFromHeader(row.to_email ?? "").name : row.from_name;
      const m = matchSubmission(matchEmail, matchName, subs);
      if (m) {
        await admin
          .from("email_messages")
          .update({ matched_submission_id: m.id, match_confidence: m.confidence })
          .eq("id", row.id);
        rematchedCount++;
      }
    }

    const fetched: GmailMessage[] = [];
    for (let i = 0; i < newIds.length; i += FETCH_BATCH_SIZE) {
      const chunk = newIds.slice(i, i + FETCH_BATCH_SIZE);
      const results = await Promise.all(chunk.map(async (id) => {
        try {
          const r = await fetch(`${GMAIL_GATEWAY}/users/me/messages/${id}?format=full`, {
            headers: gmailHeaders(lovableKey, gmailKey),
          });
          if (!r.ok) {
            console.error(`Gmail message fetch failed for ${id}: ${r.status} ${await r.text()}`);
            return null;
          }
          return (await r.json()) as GmailMessage;
        } catch (error) {
          console.error(`Gmail message fetch errored for ${id}`, error);
          return null;
        }
      }));
      fetched.push(...results.filter((m): m is GmailMessage => !!m));
    }

    const isIndeedSender = (email: string, name: string | null) => {
      const e = (email || "").toLowerCase();
      const n = (name || "").toLowerCase();
      const domain = e.split("@")[1] || "";
      // Job-board mail comes from indeed.com, subdomains, and indeedemail.com.
      return domain.includes("indeed") || n === "indeed" || n.startsWith("indeed ");
    };
    const INTERNAL_DOMAINS_INSERT = ["texascemeterybrokers.com", "bayercemeterybrokers.com"];
    const isInternalAddr = (e: string) =>
      INTERNAL_DOMAINS_INSERT.some((d) => (e || "").toLowerCase().endsWith("@" + d)) || ["texascemeterybrokers@gmail.com"].includes((e || "").toLowerCase().trim());
    const fetchedThreads = [...new Set(fetched.map(msg => msg.threadId))];
    for (let i = 0; i < fetchedThreads.length; i += 5) {
      await Promise.all(fetchedThreads.slice(i, i + 5).map(tid => campaignStatus(tid)));
    }
    const rows = await Promise.all(fetched.map(async (msg) => {
      const headers = msg.payload?.headers ?? [];
      const fromRaw = header(headers, "From");
      const { email: fromEmail, name: fromName } = parseFromHeader(fromRaw);
      // Job-board mail (Indeed) is never customer mail — don't store it at all.
      if (isIndeedSender(fromEmail, fromName)) return null;
      const subject = header(headers, "Subject");
      const toEmail = header(headers, "To");
      const messageDate = Number.parseInt(msg.internalDate ?? "", 10);
      const receivedAt = Number.isFinite(messageDate) ? new Date(messageDate).toISOString() : new Date(header(headers, "Date") || Date.now()).toISOString();
      const { text, html } = extractBody(msg.payload);
      // For outgoing mail (sent by us), match on the recipient instead of sender.
      const outgoing = isInternalAddr(fromEmail);
      const matchEmail = outgoing ? parseFromHeader(toEmail).email : fromEmail;
      const matchName = outgoing ? parseFromHeader(toEmail).name : fromName;
      // Automated customer-facing mail (e.g. the seller thank-you) is kept out
      // of the submission thread so records don't all open with our own email.
      // Any reply from the customer is unmarked and still attaches normally.
      const autoMarker = header(headers, "X-TCB-Auto");
      const campaign = await campaignStatus(msg.threadId);
      const match = autoMarker || campaign !== false ? null : matchSubmission(matchEmail, matchName, subs);

      return {
        gmail_message_id: msg.id,
        gmail_thread_id: msg.threadId,
        from_email: fromEmail,
        from_name: fromName,
        to_email: toEmail,
        subject,
        snippet: msg.snippet ?? "",
        body_text: text || null,
        body_html: html || null,
        received_at: receivedAt,
        is_read: !(msg.labelIds ?? []).includes("UNREAD"),
        ai_summary: null,
        ai_intent: null,
        ai_draft_reply: null,
        ai_analyzed_at: null,
        matched_submission_id: match?.id ?? null,
        match_confidence: campaign === true ? CAMPAIGN_EXCLUDED : autoMarker ? "excluded" : campaign === null ? "pending_thread_origin" : (match?.confidence ?? "none"),
      };
    }));
    const validRows = rows.filter((r): r is NonNullable<typeof r> => !!r);

    let insertedCount = 0;
    let bayerCreated = 0;
    let inserted: any[] | null = null;
    if (validRows.length > 0) {
      const { data: insertedData, error: insertError } = await admin
        .from("email_messages")
        // A timed read and a staff read can overlap; the second one skips what the first saved.
        .upsert(validRows, { onConflict: "gmail_message_id", ignoreDuplicates: true })
        .select("id, gmail_message_id, gmail_thread_id, subject, from_email, from_name, body_text, received_at, matched_submission_id, match_confidence");
      if (insertError) {
        console.error("Email insert failed", insertError);
        return json({ error: `Email insert failed: ${insertError.message}` }, 500);
      }
      inserted = insertedData;
      insertedCount = inserted?.length ?? 0;

      // Auto-create contact_submissions for Bayer "Sell a Plot" form emails.
      for (const em of (inserted ?? []) as any[]) {
        const parsed = parseBayerSellAPlot(em.subject ?? "", em.from_email ?? "", em.body_text ?? "");
        if (!parsed) continue;
        try {
          // Skip if already imported (unique index on bayer_entry_id).
          const { data: existingSub } = await admin
            .from("contact_submissions")
            .select("id")
            .eq("bayer_entry_id", parsed.bayer_entry_id)
            .maybeSingle();
          if (existingSub) {
            await admin.from("email_messages")
              .update({ matched_submission_id: existingSub.id, match_confidence: "high" })
              .eq("id", em.id);
            continue;
          }
          const newId = crypto.randomUUID();
          const { error: subErr } = await admin.from("contact_submissions").insert({
            id: newId,
            source: "seller_quote",
            customer_kind: "seller",
            inquiry_channel: "bayer_sell_a_plot",
            bayer_entry_id: parsed.bayer_entry_id,
            name: parsed.name,
            email: parsed.email,
            phone: parsed.phone,
            cemetery: parsed.cemetery,
            cemetery_city: parsed.cemetery_city,
            spaces: parsed.spaces,
            details: parsed.details,
            deed_owner_names: parsed.deed_owner_names,
            deed_owners_status: parsed.deed_owners_status,
            relationship_to_owner: parsed.relationship_to_owner,
            purchase_info: parsed.purchase_info,
            message: parsed.additional_info,
            source_email_id: em.id,
            created_at: em.received_at,
          });
          if (subErr) {
            console.error("Bayer submission insert failed", subErr);
            continue;
          }
          await admin.from("email_messages")
            .update({ matched_submission_id: newId, match_confidence: "high" })
            .eq("id", em.id);
          bayerCreated++;
          // Fire-and-forget owner notification email
          try {
            await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/inquiry-notification-email`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
              },
              body: JSON.stringify({ submission_id: newId }),
            });
          } catch (e) {
            console.warn("inquiry-notification-email invoke failed (non-fatal):", e);
          }
        } catch (err) {
          console.error("Bayer parse error", err);
        }
      }
    }

    // ===== Link unmatched inbound emails, or open a record for a new sender =====
    // Mail is tied to a record by the sender's address, or by a thread already
    // linked to a record (a customer replying from a second address). A new
    // sender who wrote to us first gets a Texas record (emailCreatesRecord);
    // replies to threads we opened, and older mail, stay in the Inbox.
    let autoCreatedSubmissions = 0;
    {
      const { data: backlog } = await admin
        .from("email_messages")
        .select("id, gmail_thread_id, from_email, from_name, subject, body_text, received_at, match_confidence")
        .is("matched_submission_id", null)
        .or(`match_confidence.is.null,and(match_confidence.neq.${CAMPAIGN_EXCLUDED},match_confidence.neq.excluded)`)
        .order("received_at", { ascending: false })
        .limit(500);
      const seen = new Set<string>();
      for (const em of [...((inserted ?? []) as any[]), ...((backlog ?? []) as any[])]) {
        try {
          if (seen.has(em.id) || em.matched_submission_id) continue;
          seen.add(em.id);
          if (em.match_confidence === "excluded" || em.match_confidence === CAMPAIGN_EXCLUDED) continue;
          const fromEmail = (em.from_email ?? "").toLowerCase();
          if (!fromEmail || fromEmail === "unknown@unknown.local" || isOurAddress(fromEmail)) continue;

          const { data: existsSub } = await admin
            .from("contact_submissions")
            .select("id")
            .ilike("email", fromEmail)
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          let recordId: string | null = existsSub?.id ?? null;
          if (!recordId && em.gmail_thread_id) {
            const { data: siblings } = await admin
              .from("email_messages")
              .select("matched_submission_id, contact_submissions!inner(deleted_at)")
              .eq("gmail_thread_id", em.gmail_thread_id)
              .not("matched_submission_id", "is", null)
              .is("contact_submissions.deleted_at", null)
              .limit(1);
            recordId = siblings?.[0]?.matched_submission_id ?? null;
          }
          let created = false;
          if (!recordId && em.gmail_thread_id && Date.parse(em.received_at ?? "") >= Date.parse(EMAIL_RECORDS_FROM)
            && emailCreatesRecord(em.received_at, await campaignStatus(em.gmail_thread_id))) {
            const newId = crypto.randomUUID();
            const { error: subErr } = await admin.from("contact_submissions").insert({
              id: newId,
              source: "contact",
              inquiry_channel: "email_inbound",
              pipeline_region: "texas",
              name: em.from_name ?? null,
              email: fromEmail,
              message: em.body_text ?? em.subject ?? null,
              source_email_id: em.id,
              created_at: em.received_at,
            });
            if (subErr) {
              console.warn("email record creation failed", subErr.message);
              continue;
            }
            recordId = newId;
            created = true;
            autoCreatedSubmissions++;
            subs.unshift({
              id: newId, name: em.from_name ?? null, email: fromEmail, source: "contact",
              cemetery: null, message: em.body_text ?? null, created_at: em.received_at,
            });
          }
          if (!recordId) continue;
          await admin.from("email_messages")
            .update({ matched_submission_id: recordId, match_confidence: existsSub || created ? "high" : "medium" })
            .eq("id", em.id);
        } catch (e) {
          console.warn("unmatched email linking error", e);
        }
      }
    }
    totalAutoCreated += autoCreatedSubmissions;




    // ===== Attachment processing (runs every sync, even when no new emails arrived) =====
    // Save attachments from matched incoming emails onto the customer's profile.
    // Skip emails sent FROM our own staff addresses so we only capture what customers send IN.
    {
      const INTERNAL_DOMAINS = ["texascemeterybrokers.com", "bayercemeterybrokers.com"];
      const isInternalSender = (e: string) =>
        INTERNAL_DOMAINS.some((d) => (e || "").toLowerCase().endsWith("@" + d)) || ["texascemeterybrokers@gmail.com"].includes((e || "").toLowerCase().trim());

      const processAttachmentsForEmail = async (
        em: { id: string; gmail_message_id: string; from_email: string; subject: string | null },
        payload: GmailMessage["payload"],
        customer_profile_id: string,
      ): Promise<number> => {
        const attachments = collectAttachments(payload);
        if (attachments.length === 0) return 0;
        let saved = 0;
        for (const att of attachments) {
          try {
            const expectedPath = `${customer_profile_id}/email_${em.gmail_message_id}_${att.partId}_${(att.filename || "attachment").replace(/[^a-zA-Z0-9._-]/g, "_")}`;
            // Skip if already saved (dedupe across re-runs / backfills).
            const { data: existingFile } = await admin
              .from("customer_files")
              .select("id")
              .eq("file_path", expectedPath)
              .maybeSingle();
            if (existingFile) continue;
            // Mail providers cap attachments well below this; anything larger is not stored.
            if (att.size > 40 * 1024 * 1024) { console.warn("attachment skipped: too large"); continue; }

            const r = await fetch(
              `${GMAIL_GATEWAY}/users/me/messages/${em.gmail_message_id}/attachments/${att.attachmentId}`,
              { headers: gmailHeaders(lovableKey, gmailKey) },
            );
            if (!r.ok) {
              console.warn(`attachment fetch failed ${r.status}`);
              continue;
            }
            const ad = await r.json();
            const data: string = ad.data ?? "";
            if (!data || data.length > 56 * 1024 * 1024) continue;
            const padded = data.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(data.length / 4) * 4, "=");
            const bin = atob(padded);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

            const { error: upErr } = await admin.storage
              .from("customer-files")
              .upload(expectedPath, bytes, { contentType: safeUploadType(att.mimeType), upsert: true });
            if (upErr) {
              console.warn("attachment upload failed", upErr.message);
              continue;
            }
            const { data: insRow, error: insErr } = await admin.from("customer_files").insert({
              customer_profile_id,
              uploaded_by_user_id: null,
              uploaded_by_name: `Email from ${em.from_email}`,
              file_name: att.filename,
              file_path: expectedPath,
              file_size: bytes.byteLength,
              mime_type: att.mimeType,
              document_type: "Email attachment",
              notes: em.subject ? `From email: ${em.subject}` : null,
            }).select("id").maybeSingle();
            if (insErr) {
              console.warn("customer_files insert failed", insErr.message);
              continue;
            }
            await admin.from("customer_activity_log").insert({
              customer_profile_id,
              actor_user_id: null,
              actor_name: "Inbox sync",
              action_type: "file_uploaded",
              action_summary: `Saved email attachment "${att.filename}" from ${em.from_email}`,
            });
            // Fire-and-forget AI extraction
            if (insRow?.id) {
              fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/extract-attachment-info`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
                body: JSON.stringify({ file_id: insRow.id }),
              }).catch((e) => console.warn("extract invoke failed", e));
            }
            saved++;
          } catch (e) {
            console.warn("attachment processing error", e);
          }
        }
        return saved;
      };

      const msgById = new Map<string, GmailMessage>(fetched.map((m) => [m.id, m]));
      let attachmentsSaved = 0;
      for (const em of (inserted ?? []) as any[]) {
        try {
          if (!em.matched_submission_id) continue;
          if (isInternalSender(em.from_email)) continue;
          const msg = msgById.get(em.gmail_message_id);
          if (!msg) continue;
          const customerProfileId = await findOrCreateCustomerProfileForSubmission(admin, em.matched_submission_id);
          if (!customerProfileId) continue;
          attachmentsSaved += await processAttachmentsForEmail(em, msg.payload, customerProfileId);
        } catch (e) {
          console.warn("attachment loop error", e);
        }
      }

      // Backfill: process attachments for previously-synced matched emails that haven't been handled yet.
      // We re-fetch the Gmail message in parallel batches to stay within the function's 60s budget.
      try {
        const backfillLimit = body.attachmentBackfillLimit ?? 25;
        const { data: backfillCandidates } = backfillLimit > 0 ? await admin
          .from("email_messages")
          .select("id, gmail_message_id, gmail_thread_id, from_email, subject, matched_submission_id, received_at")
          .not("matched_submission_id", "is", null)
          .order("received_at", { ascending: false })
          .limit(backfillLimit) : { data: [] };
        const BACKFILL_CONCURRENCY = 8;
        const candidates = (backfillCandidates ?? []) as any[];
        for (let i = 0; i < candidates.length; i += BACKFILL_CONCURRENCY) {
          const chunk = candidates.slice(i, i + BACKFILL_CONCURRENCY);
          await Promise.all(chunk.map(async (em) => {
            try {
              if (isInternalSender(em.from_email)) return;
              const customerProfileId = await findOrCreateCustomerProfileForSubmission(admin, em.matched_submission_id);
              if (!customerProfileId) return;
              // Cheap skip: any file already saved for this gmail message means done.
              const { data: anyExisting } = await admin
                .from("customer_files")
                .select("id")
                .like("file_path", `${customerProfileId}/email_${em.gmail_message_id}_%`)
                .limit(1)
                .maybeSingle();
              if (anyExisting) return;
              const r = await fetch(`${GMAIL_GATEWAY}/users/me/messages/${em.gmail_message_id}?format=full`, {
                headers: gmailHeaders(lovableKey, gmailKey),
              });
              if (!r.ok) {
                if (r.status !== 404) console.warn(`backfill fetch failed ${r.status}`);
                return;
              }
              const msg = (await r.json()) as GmailMessage;
              attachmentsSaved += await processAttachmentsForEmail(em, msg.payload, customerProfileId);
            } catch (e) {
              console.warn("backfill item error", e);
            }
          }));
        }
      } catch (e) {
        console.warn("backfill error", e);
      }
    }



    // ============================================================
    // Thread expansion — pull EVERY message in the threads we've seen
    // (including our Sent replies, which the INBOX-only list query skips)
    // so the admin UI can show the complete back-and-forth.
    // ============================================================
    let threadExpandedCount = 0;
    try {
      const INTERNAL_DOMAINS_TX = ["texascemeterybrokers.com", "bayercemeterybrokers.com"];
      const isInternal = (e: string) =>
        INTERNAL_DOMAINS_TX.some((d) => (e || "").toLowerCase().endsWith("@" + d)) || ["texascemeterybrokers@gmail.com"].includes((e || "").toLowerCase().trim());
      const threadIds = new Set<string>();
      for (const m of fetched) if (m.threadId) threadIds.add(m.threadId);
      // Also expand threads for the most recent matched submissions so older
      // chains backfill over successive syncs.
      const threadBackfillLimit = body.threadBackfillLimit ?? 60;
      if (threadBackfillLimit > 0) {
        const { data: recentMatched } = await admin
          .from("email_messages")
          .select("gmail_thread_id")
          .not("matched_submission_id", "is", null)
          .order("received_at", { ascending: false })
          .limit(threadBackfillLimit);
        for (const r of (recentMatched ?? []) as any[]) {
          if (r.gmail_thread_id) threadIds.add(r.gmail_thread_id);
        }
      }

      const THREAD_CONCURRENCY = 5;
      const threadList = Array.from(threadIds);
      // Cap to keep us within the 60s budget; remaining threads catch up next sync.
      const cappedThreads = threadList.slice(0, body.maxThreadsPerSync ?? 80);

      for (let i = 0; i < cappedThreads.length; i += THREAD_CONCURRENCY) {
        const chunk = cappedThreads.slice(i, i + THREAD_CONCURRENCY);
        await Promise.all(chunk.map(async (tid) => {
          try {
            const msgs = await loadThread(tid);
            if (!msgs) return;
            const campaign = await campaignStatus(tid);
            if (msgs.length === 0) return;
            const msgIds = msgs.map((m) => m.id);
            const { data: alreadyHave } = await admin
              .from("email_messages")
              .select("gmail_message_id")
              .in("gmail_message_id", msgIds);
            const have = new Set((alreadyHave ?? []).map((x: any) => x.gmail_message_id));
            const missing = msgs.filter((m) => !have.has(m.id));
            if (missing.length === 0) return;
            const newRows = missing.map((msg) => {
              const headers = msg.payload?.headers ?? [];
              const fromRaw = header(headers, "From");
              const { email: fromEmail, name: fromName } = parseFromHeader(fromRaw);
              const subject = header(headers, "Subject");
              const toEmail = header(headers, "To");
              const messageDate = Number.parseInt(msg.internalDate ?? "", 10);
              const receivedAt = Number.isFinite(messageDate)
                ? new Date(messageDate).toISOString()
                : new Date(header(headers, "Date") || Date.now()).toISOString();
              const { text, html } = extractBody(msg.payload);
              // Try matching by the OTHER party — if from us, match on the To address.
              const isOutgoing = isInternal(fromEmail);
              const matchEmail = isOutgoing ? parseFromHeader(toEmail).email : fromEmail;
              const matchName = isOutgoing ? parseFromHeader(toEmail).name : fromName;
              const autoMarker = header(headers, "X-TCB-Auto");
              const match = autoMarker || campaign !== false ? null : matchSubmission(matchEmail, matchName, subs);
              return {
                gmail_message_id: msg.id,
                gmail_thread_id: msg.threadId,
                from_email: fromEmail,
                from_name: fromName,
                to_email: toEmail,
                subject,
                snippet: msg.snippet ?? "",
                body_text: text || null,
                body_html: html || null,
                received_at: receivedAt,
                is_read: !(msg.labelIds ?? []).includes("UNREAD"),
                ai_summary: null,
                ai_intent: null,
                ai_draft_reply: null,
                ai_analyzed_at: null,
                matched_submission_id: match?.id ?? null,
                match_confidence: campaign === true ? CAMPAIGN_EXCLUDED : autoMarker ? "excluded" : campaign === null ? "pending_thread_origin" : (match?.confidence ?? "none"),
              };
            });
            const { error: insErr } = await admin.from("email_messages").insert(newRows);
            if (insErr) {
              console.warn("thread expansion insert failed", insErr.message);
              return;
            }
            threadExpandedCount += newRows.length;
          } catch (e) {
            console.warn("thread expansion item error", e);
          }
        }));
      }
    } catch (e) {
      console.warn("thread expansion error", e);
    }
    totalNewlySynced += threadExpandedCount;



    totalPageSize += ids.length;
    totalAlreadyCached += existingIds.size;
    totalNewlySynced += insertedCount;
    totalRematched += rematchedCount;
    totalBayerCreated += bayerCreated;
    totalAutoCreated += autoCreatedSubmissions;
    if (listData.nextPageToken) lastNextPageToken = listData.nextPageToken;
    aggregateResultSize += listData.resultSizeEstimate ?? 0;
    } // end for each gmailKey

    // ===== Copy each new buyer email to the owners (never to the buyer) =====
    // Each email is claimed (buyer_forwarded_at) before it is sent, so it goes once.
    let buyerEmailsForwarded = 0;
    try {
      const sendKey = Deno.env.get("GOOGLE_MAIL_API_KEY");
      const since = new Date(Math.max(Date.parse(BUYER_FORWARD_FROM), Date.now() - 3 * 86400000)).toISOString();
      const { data: due, error: dueErr } = sendKey ? await admin
        .from("email_messages")
        .select("id, from_email, from_name, subject, body_text, snippet, received_at, contact_submissions!email_messages_matched_submission_id_fkey!inner(id, name, phone, cemetery, customer_kind, source, deleted_at)")
        .is("buyer_forwarded_at", null)
        .not("matched_submission_id", "is", null)
        .gte("received_at", since)
        .not("from_email", "ilike", "%@texascemeterybrokers.com")
        .not("from_email", "ilike", "%@bayercemeterybrokers.com")
        .not("from_email", "ilike", "%@bayerbrokers.com")
        .neq("from_email", "texascemeterybrokers@gmail.com")
        .is("contact_submissions.deleted_at", null)
        .or(`customer_kind.eq.buyer,source.in.(${BUYER_SOURCES.join(",")})`, { referencedTable: "contact_submissions" })
        .order("received_at", { ascending: true })
        .limit(40) : { data: [], error: null };
      if (dueErr) console.warn("buyer forward lookup failed", dueErr.message);
      for (const em of (due ?? []) as any[]) {
        if (buyerEmailsForwarded >= 10) break;
        const buyer = Array.isArray(em.contact_submissions) ? em.contact_submissions[0] : em.contact_submissions;
        if (!isBuyerRecord(buyer) || isOurAddress(em.from_email ?? "")) continue;
        const { data: claimed } = await admin.from("email_messages")
          .update({ buyer_forwarded_at: new Date().toISOString() })
          .eq("id", em.id).is("buyer_forwarded_at", null).select("id");
        if (!claimed?.length) continue;
        const rawSubject = buyerForwardSubject(em, buyer);
        const subject = /^[\x20-\x7E]*$/.test(rawSubject) ? rawSubject : `=?UTF-8?B?${btoa(unescape(encodeURIComponent(rawSubject)))}?=`;
        const mime = [
          `From: Texas Cemetery Brokers <texascemeterybrokers@gmail.com>`,
          `To: ${BUYER_FORWARD_TO}`,
          `Subject: ${subject}`,
          `MIME-Version: 1.0`,
          `Content-Type: text/html; charset="UTF-8"`,
          `Content-Transfer-Encoding: base64`,
          ``,
          btoa(unescape(encodeURIComponent(buyerForwardHtml(em, buyer)))).match(/.{1,76}/g)?.join("\r\n") ?? "",
        ].join("\r\n");
        const raw = btoa(mime).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        const res = await fetch(`${GMAIL_GATEWAY}/users/me/messages/send`, {
          method: "POST",
          headers: { ...gmailHeaders(lovableKey, sendKey!), "Content-Type": "application/json" },
          body: JSON.stringify({ raw }),
        });
        if (res.ok) buyerEmailsForwarded++;
        else {
          // A clear refusal means nothing went out: release it for the next sync.
          console.warn("buyer forward failed", res.status, (await res.text()).slice(0, 300));
          await admin.from("email_messages").update({ buyer_forwarded_at: null }).eq("id", em.id);
          break;
        }
      }
    } catch (e) {
      console.warn("buyer forward error", e);
    }

    return json({
      success: true,
      buyer_emails_forwarded: buyerEmailsForwarded,
      mailboxes_synced: gmailKeys.length,
      page_size: totalPageSize,
      already_cached: totalAlreadyCached,
      newly_synced: totalNewlySynced,
      rematched: totalRematched,
      next_page_token: lastNextPageToken,
      has_more: Boolean(lastNextPageToken),
      result_size_estimate: aggregateResultSize,
      bayer_imported: totalBayerCreated,
      auto_created_submissions: totalAutoCreated,
      marketing_submissions_hidden: marketingHidden,
    });
  } catch (e) {
    console.error("sync-inbox error", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});

function gmailHeaders(lovableKey: string, gmailKey: string): HeadersInit {
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": gmailKey,
    "Content-Type": "application/json",
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ---- Bayer "Sell a Plot" form parser ---------------------------------------
// Detects emails generated by https://bayercemeterybrokers.com/list-a-plot-california/
// Subject pattern: "New Sell a Plot entry: #1234"
// Body is a label/value sequence. We extract canonical fields.
interface BayerSellAPlot {
  bayer_entry_id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  cemetery: string | null;
  cemetery_city: string | null;
  spaces: string | null;
  details: string | null;
  deed_owner_names: string | null;
  deed_owners_status: string | null;
  relationship_to_owner: string | null;
  purchase_info: string | null;
  additional_info: string | null;
}

function parseBayerSellAPlot(subject: string, fromEmail: string, body: string): BayerSellAPlot | null {
  const subjectMatch = subject.match(/Sell a Plot entry:\s*#(\d+)/i);
  if (!subjectMatch) return null;
  // Sender check is a soft hint; subject + body labels are the strong signal.
  const fromOk = /bayer/i.test(fromEmail) || /bayer/i.test(body);
  if (!fromOk) return null;

  const bayerEntryId = subjectMatch[1];
  const text = (body || "").replace(/&#039;/g, "'").replace(/&amp;/g, "&");

  // Split into trimmed non-blank lines. Email body is label / blank / blank / value / blank...
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const KNOWN_LABELS = [
    "Name", "Email", "Phone",
    "Cemetery name", "Cemetery City and State",
    "Number of plots/spaces", "Description and location of plots/spaces",
    "Plot owner's name as it appears on the deed",
    "Plot owners name as it appears on the deed",
    "Are the plot owner/s named on the deed currently living or deceased?",
    "Are the plot owners named on the deed currently living or deceased?",
    "Your relationship to the plot owner/s named on the deed",
    "Your relationship to the plot owners named on the deed",
    "When was the plot/s purchased and for what amount? (estimate is OK)",
    "When was the plots purchased and for what amount? (estimate is OK)",
    "When was the plot purchased and for what amount? (estimate is OK)",
    "Any additional information you'd like us to know?",
    "Any additional information youd like us to know?",
  ];
  const isLabel = (s: string) => KNOWN_LABELS.some((l) => l.toLowerCase() === s.toLowerCase().replace(/\s+/g, " ").trim());

  // Collect every non-label line between this label and the next known label,
  // so multi-line answers (e.g. long "additional information") aren't truncated.
  // Lines that look like form metadata appended by the website (URL of the page,
  // browser user-agent, IP address). These are NOT customer content and must be
  // stripped from every captured field.
  const isJunkLine = (s: string): boolean => {
    const t = s.trim();
    if (!t) return true;
    // URL
    if (/^https?:\/\/\S+$/i.test(t)) return true;
    // IPv4
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(t)) return true;
    // IPv6 (loose)
    if (/^[0-9a-f]{0,4}(:[0-9a-f]{0,4}){2,7}$/i.test(t)) return true;
    // User-Agent strings
    if (/Mozilla\/\d|AppleWebKit\/|Chrome\/|Safari\/|Firefox\/|Edge\/|Gecko\//i.test(t)) return true;
    return false;
  };

  const grab = (...labels: string[]): string | null => {
    for (const label of labels) {
      const target = label.toLowerCase();
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase() === target) {
          const collected: string[] = [];
          for (let j = i + 1; j < lines.length; j++) {
            if (isLabel(lines[j])) break;
            if (isJunkLine(lines[j])) continue;
            collected.push(lines[j]);
          }
          if (collected.length) return collected.join("\n");
        }
      }
    }
    return null;
  };

  return {
    bayer_entry_id: bayerEntryId,
    name: grab("Name"),
    email: grab("Email"),
    phone: grab("Phone"),
    cemetery: grab("Cemetery name"),
    cemetery_city: grab("Cemetery City and State"),
    spaces: grab("Number of plots/spaces"),
    details: grab("Description and location of plots/spaces"),
    deed_owner_names: grab("Plot owner's name as it appears on the deed", "Plot owners name as it appears on the deed"),
    deed_owners_status: grab("Are the plot owner/s named on the deed currently living or deceased?", "Are the plot owners named on the deed currently living or deceased?"),
    relationship_to_owner: grab("Your relationship to the plot owner/s named on the deed", "Your relationship to the plot owners named on the deed"),
    purchase_info: grab("When was the plot/s purchased and for what amount? (estimate is OK)", "When was the plots purchased and for what amount? (estimate is OK)", "When was the plot purchased and for what amount? (estimate is OK)"),
    additional_info: grab("Any additional information you'd like us to know?", "Any additional information youd like us to know?"),
  };
}
