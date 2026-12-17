// Rules for the public Community Forum, shared by the server function, the
// website and the tests. Pure: no network, no database.

export const FORUM_TOPICS = [
  { id: "selling", label: "Selling a plot", blurb: "Listing a plot, finding a buyer and how long a sale takes." },
  { id: "buying", label: "Buying a plot", blurb: "Buying from an owner instead of the cemetery." },
  { id: "prices", label: "Prices and value", blurb: "What plots cost and what yours may sell for." },
  { id: "transfers", label: "Transfers and paperwork", blurb: "Deeds, cemetery transfer fees and the forms involved." },
  { id: "inherited", label: "Inherited plots", blurb: "Plots left by a relative, and proving who owns them." },
  { id: "scams", label: "Scams and safety", blurb: "Calls, letters and offers that do not seem right." },
  { id: "general", label: "General", blurb: "Anything else about cemetery property." },
] as const;
export type ForumTopicId = (typeof FORUM_TOPICS)[number]["id"];

export const FORUM_LIMITS = { titleMin: 10, titleMax: 140, bodyMax: 4000, answerMin: 2, nameMax: 40, perHour: 6, perDay: 20 };
export const ANONYMOUS_NAME = "Anonymous";

export const cleanText = (v: unknown, max: number) =>
  String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);

const URL_RE = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(com|net|org|io|co|info|biz|us|xyz|ru|cn|shop|site|online|app|link|top|me)\b/i;
const EMAIL_RE = /[a-z0-9._%+-]+\s*(@|\(at\)|\[at\])\s*[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/;

/** A visitor's post waits for staff approval when it carries a link, an email address or a phone number. */
export const needsReview = (...parts: string[]) => {
  const text = parts.join("\n");
  return URL_RE.test(text) || EMAIL_RE.test(text) || PHONE_RE.test(text);
};

/** Visitors' posts appear at once unless they need review; staff posts always appear. */
export const statusForPost = (isStaff: boolean, ...parts: string[]): "published" | "pending" =>
  !isStaff && needsReview(...parts) ? "pending" : "published";

export const slugFor = (title: string) =>
  title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 70).replace(/-$/, "") || "question";

export const isTopic = (v: unknown): v is ForumTopicId => FORUM_TOPICS.some((t) => t.id === v);
export const topicLabel = (id: string) => FORUM_TOPICS.find((t) => t.id === id)?.label ?? "General";

export const questionError = (title: string, body: string): string | null => {
  if (title.length < FORUM_LIMITS.titleMin) return `Please write your question in at least ${FORUM_LIMITS.titleMin} characters.`;
  if (title.length > FORUM_LIMITS.titleMax) return `Please keep the question under ${FORUM_LIMITS.titleMax} characters and put the detail below it.`;
  if (body.length > FORUM_LIMITS.bodyMax) return "Please shorten the detail.";
  return null;
};
export const answerError = (body: string): string | null =>
  body.length < FORUM_LIMITS.answerMin ? "Please write an answer first." : null;

/** The name shown on a staff reply: the one they saved, else first name and last initial. */
export const staffForumName = (saved?: string | null, fullName?: string | null) => {
  const s = cleanText(saved, FORUM_LIMITS.nameMax);
  if (s) return s;
  const parts = cleanText(fullName, 80).split(/\s+/).filter(Boolean);
  if (!parts.length) return "Texas Cemetery Brokers";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]![0]!.toUpperCase()}` : parts[0];
};
export const DEFAULT_STAFF_TITLE = "Texas Cemetery Brokers";

/** Only signed-in staff can post under the staff mark, and they may switch it off to post as an ordinary member. */
export const postsAsStaff = (isStaff: boolean, asStaff: unknown) => isStaff && asStaff !== false;
