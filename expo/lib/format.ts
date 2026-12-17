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
