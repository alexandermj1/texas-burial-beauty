export const money = (value: number | null | undefined) => (value == null ? "—" : `$${Math.round(value).toLocaleString("en-US")}`);

export const countWord = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"][n] ?? String(n);

/** "Friday 3:40 PM" for a hold's deadline. */
export const untilLabel = (iso: string) => new Date(iso).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" });

export const statusLabel: Record<string, string> = {
  draft: "Drafted", sent: "Sent to buyer", viewed: "Buyer opened it", buyer_signed: "Buyer signed", countersigned: "Fully signed", paid: "Paid", void: "Withdrawn",
};

export const dayPart = (now = new Date()) => (now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "afternoon" : "evening");
