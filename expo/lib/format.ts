export const money = (value: number | null | undefined) => (value == null ? "—" : `$${Math.round(value).toLocaleString("en-US")}`);

export const countWord = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"][n] ?? String(n);

/** "Friday 3:40 PM" for a hold's deadline. */
export const untilLabel = (iso: string) => new Date(iso).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" });

export const statusLabel: Record<string, string> = {
  draft: "Drafted", sent: "Sent to buyer", viewed: "Buyer opened it", buyer_signed: "Buyer signed", countersigned: "Fully signed", paid: "Paid", void: "Withdrawn",
};

export const dayPart = (now = new Date()) => (now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "afternoon" : "evening");

/** "2 days 4 hrs" until a hold runs out; "under an hour" at the end. */
export function timeLeft(iso: string, now = Date.now()) {
  const hours = Math.floor((new Date(iso).getTime() - now) / 3_600_000);
  if (hours < 1) return "under an hour";
  const d = Math.floor(hours / 24), h = hours % 24;
  return [d ? `${d} ${d === 1 ? "day" : "days"}` : "", h ? `${h} ${h === 1 ? "hr" : "hrs"}` : ""].filter(Boolean).join(" ");
}

export const andList = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

const shortDay = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Where a purchase agreement stands, in one line: drafted, emailed and when, opened, signed, paid. */
export function agreementProgress(a: { status: string; emailedAt: string | null; sentAt: string | null; signedAt: string | null; paidAt: string | null }) {
  if (a.status === "paid") return `Paid${a.paidAt ? ` ${shortDay(a.paidAt)}` : ""} · sold`;
  if (a.status === "buyer_signed" || a.status === "countersigned") return `Signed${a.signedAt ? ` ${shortDay(a.signedAt)}` : ""} · payment awaited`;
  if (a.status === "draft") return "Drafted · not sent to the buyer";
  const opened = a.status === "viewed" ? " · opened" : "";
  return a.emailedAt ? `Emailed ${shortDay(a.emailedAt)}${opened} · not signed yet` : `Opened for signing${a.sentAt ? ` ${shortDay(a.sentAt)}` : ""} · not emailed, not signed`;
}

/** "(310) 804-0986" from "+13108040986". */
export const phoneLabel = (phone: string) => { const d = phone.replace(/\D/g, "").slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : phone; };

/** The reason the office gave for refusing something, when it gave one in words. */
export const serverMessage = (e: unknown) => { const b = (e as { body?: unknown } | null)?.body as { error?: unknown; message?: unknown } | string | undefined; const m = typeof b === "string" ? b : b?.error ?? b?.message; return typeof m === "string" ? m : ""; };

/** A plot's price before the cemetery's own transfer fee. Our buyer price carries that fee once, so it comes off once. */
export const priceBeforeFee = (withFee: number, transferFee: number | null | undefined) => withFee - Math.max(0, transferFee ?? 0);
