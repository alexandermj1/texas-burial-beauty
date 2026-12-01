// Content and small rules for the cemetery property scam warning.
// Seller reports are summarised from The Cemetery Exchange's public scam alert
// list; names, phone numbers and account details are never repeated here.

export const SCAM_GUIDE_PATH = "/cemetery-plot-scams";
export const SCAM_GUIDE_UPDATED = "December 2026";

export const SCAM_GUIDE_SEO = {
  title: "Texas Online Cemetery Property Scam Warning",
  description:
    "Recurring listing fees, subscriptions that never end, and fake buyers: what to watch for when selling cemetery property in Texas, and what to ask before you pay. Free to reprint.",
};

export const SOURCES = {
  aarpHelpline: "https://www.aarp.org/money/scams-fraud/helpline/",
  texasChapter711: "https://tcss.legis.texas.gov/resources/HS/htm/HS.711.htm",
  texasSb614: "https://capitol.texas.gov/tlodocs/86R/analysis/pdf/SB00614S.pdf",
  ftcReport: "https://reportfraud.ftc.gov",
  usFunerals: "https://us-funerals.com/cemetery-plot-buying-and-selling/",
  fca: "https://fcaga.org/pricing/cutting-costs/cemetery-savings/plot-resales/",
  texasAg: "https://www.texasattorneygeneral.gov/consumer-protection",
  texasBanking: "https://www.dob.texas.gov",
} as const;

/** The Cemetery Exchange is credited in words; its address is shown as text, never as a link. */
export const TCE_PAGE = "thecemeteryexchange.com/scamalerts.htm";

export const KEY_POINTS = [
  ["Watch for recurring fees.", "Monthly or yearly listing charges can add up while your plot remains unsold. Ask about the total cost, automatic renewals and how to cancel. A one-time listing fee is not, by itself, a sign of a scam."],
  ["Call the cemetery.", "Only the cemetery office can confirm who owns a plot and record a sale. Call before you sign or pay."],
  ["Look them up.", "No reviews and no street address means nowhere to complain. Use someone else."],
] as const;

export const EXAMPLES = [
  { key: "text", title: "The text message", note: "The buyer is away on business. He offers to pay now and sort out the transfer with the cemetery later.", alt: "Text message from a stranger offering to pay for a burial space now and deal with the cemetery later", width: 439, height: 809 },
  { key: "check", title: "The cashier’s check", note: "It looks real and is made out for more than the asking price. The seller’s bank said to destroy it.", alt: "Cashier's check for $5,250 sent to a plot seller", width: 730, height: 262 },
  { key: "email", title: "The email", note: "The buyer accepts the price without a question, will pay only by cashier’s check, and wants the seller’s name, address and phone number.", alt: "Email accepting a $7,000 asking price and asking for the seller's name, address and phone number so a cashier's check can be mailed", width: 554, height: 809 },
] as const;

export const DALLAS_WEEK = [
  ["April 14", "A seller with a plot at Restland in Dallas gets a text from a buyer. He says he is away on business and will meet when he returns. Asked several times to phone, he only texts."],
  ["April 20", "A cashier’s check arrives by Priority Mail for $1,950 more than the asking price. The buyer says the extra is for his funeral director and that he will collect it later."],
  ["April 21", "The seller takes the check and the texts to the bank. The bank calls it a scam and says to tear the check up."],
  ["April 22", "The seller reports it to The Cemetery Exchange, which adds it to the list. The same phone numbers were still being reported on September 28."],
] as const;

export const IN_COMMON = [
  "The buyer texts or emails and will not phone.",
  "He is out of town, out of the country, or says he cannot hear well enough to call.",
  "He accepts the price without a question, or offers more.",
  "He asks for your full name, home address and sometimes the name of your bank so a check can be mailed.",
  "The check is for more than agreed. He wants the difference sent on, often to a funeral director or casket supplier.",
  "He says the cemetery does not need to be involved yet.",
] as const;

export const PATTERNS = [
  { title: "“A buyer is waiting”", targets: "Targets sellers", how: "A caller says a buyer is ready, often at a price above what you expected. Before the sale can go ahead you must pay a listing, registration, appraisal or “title” fee.", sign: "Money is due before any sale, and the buyer is never named.", todo: "Decline. Ask for the offer in writing and say you will confirm it with the cemetery office." },
  { title: "The listing that never ends", targets: "Targets sellers", how: "A listing website charges a monthly or yearly fee to advertise your property. The fee renews automatically, and cancelling takes a letter, a call during limited hours, or a notice period.", sign: "The company is paid whether or not the property sells, and is paid for longer the longer it does not.", todo: "Before signing, ask for the total cost over three years, the cancellation steps in writing, and how many properties in your cemetery the service sold last year." },
  { title: "The overpaying buyer", targets: "Targets sellers", how: "A buyer accepts your price without questions and sends a check for more than the amount, then asks you to send back the difference. The check later fails.", sign: "An overpayment, a hurry, and a request to pass money on to someone else.", todo: "Never refund an overpayment. Wait until your bank confirms the funds have fully cleared, and complete the transfer at the cemetery office." },
  { title: "The seller who does not own it", targets: "Targets buyers", how: "An advertisement offers a plot far below the cemetery’s price. The seller wants payment by wire, gift card or payment app and promises to mail the deed.", sign: "The seller will not meet at the cemetery office or let you confirm ownership there.", todo: "Call the cemetery with the owner’s name and the property description. Pay only when the cemetery is ready to record the transfer in your name." },
  { title: "Pressure at the worst moment", targets: "Targets grieving families", how: "After a death, a family is told a price is good only today, or that the last spaces in a section are about to go.", sign: "A deadline measured in hours, and reluctance to put the offer in writing.", todo: "Ask for the offer in writing and take one day. Read it with a relative or your funeral director." },
  { title: "The company nobody can review", targets: "Targets buyers and sellers", how: "The business has a website and a toll-free number, but no street address, no Google Business Profile and no reviews anywhere. Complaints have nowhere to go, so no one sees them.", sign: "You cannot find one account from a past customer that the company did not publish itself.", todo: "Search the company name with the words “complaint” and “review”. Ask the cemetery office whether it has completed transfers with this company." },
] as const;

export const PAY_MODELS = [
  { name: "Listing subscription", paid: "Every month or year, from the day you sign.", unsold: "The company keeps collecting.", leave: "Read the cancellation terms. Many renew automatically.", ask: "“What is my total cost if this takes three years?”" },
  { name: "Upfront marketing fee", paid: "In full, before any work is done.", unsold: "The fee has already been spent.", leave: "There is nothing to cancel and rarely a refund.", ask: "“Will you take your fee from the sale instead?”" },
  { name: "Broker paid at closing", paid: "A commission, once the cemetery records the sale.", unsold: "The broker earns nothing.", leave: "Check whether the agreement is exclusive and when it ends.", ask: "“What do I receive after your commission and the transfer fee?”" },
] as const;

/** The worked subscription example: dollars a month, and the years shown. */
export const EXAMPLE_MONTHLY_FEE = 15;
export const EXAMPLE_YEARS = [1, 3, 5] as const;

export type FeePeriod = "month" | "year";

/** Total paid for a listing that charges a repeating fee, over a number of months listed. */
export function recurringListingCost(fee: number, period: FeePeriod, monthsListed: number): number {
  if (!Number.isFinite(fee) || !Number.isFinite(monthsListed) || fee <= 0 || monthsListed <= 0) return 0;
  const charges = period === "month" ? Math.ceil(monthsListed) : Math.ceil(monthsListed / 12);
  return Math.round(fee * charges * 100) / 100;
}

export const SELLING_STEPS = [
  "Find your certificate of ownership or deed. If it is in the name of a late spouse or parent, ask the cemetery what it needs to update the record.",
  "Call the cemetery office. Ask whether it will buy the plot back, what its transfer fee is, and whether it has rules on private resale.",
  "Ask what the cemetery charges today for a similar space. Expect a resale price well below that.",
  "Choose how to sell, and get the fee terms in writing before you pay or sign anything.",
  "Complete the sale at the cemetery office. Sign the transfer only after your bank confirms the payment has cleared.",
] as const;

export const BUYING_STEPS = [
  "Get the owner’s name and the exact section, lot and space.",
  "Call the cemetery and confirm that this person owns the property and may sell it.",
  "Ask the cemetery for its transfer fee and any other charges, such as opening and closing the grave.",
  "Pay when the cemetery is ready to record the transfer in your name. Do not send a wire, gift card or app payment to someone you have not verified.",
] as const;

export const CHECKLIST = [
  "Is any money due before the sale is complete?",
  "What is my total cost, in dollars, if this takes three years?",
  "How do I cancel, and may I have that in writing?",
  "What is your street address, and may I visit?",
  "Where can I read reviews you did not publish yourself?",
  "Has the cemetery office completed transfers with you before?",
  "Will the cemetery record the transfer in my name when I pay?",
  "May I take the agreement home and read it with someone I trust?",
] as const;

export const HELP = [
  { name: "Your bank or card issuer", text: "Call the number on your card or statement straight away. Ask whether the payment can be stopped or disputed, and cancel any recurring charge." },
  { name: "Federal Trade Commission", text: "Report any scam or unfair business practice to the national database used by law enforcement.", href: SOURCES.ftcReport, label: "ReportFraud.ftc.gov" },
  { name: "Texas Attorney General", text: "The Consumer Protection Division accepts complaints about businesses operating in Texas.", href: SOURCES.texasAg, label: "texasattorneygeneral.gov" },
  { name: "Texas Department of Banking", text: "Oversees perpetual care cemeteries in Texas. Contact it when the complaint is about the cemetery itself.", href: SOURCES.texasBanking, label: "dob.texas.gov" },
] as const;

/** How we are paid, stated in full wherever the guide describes its author. */
export const OWN_FEE_DISCLOSURE =
  "We charge a one-time listing fee and a commission when a sale closes, so we have a commercial interest in families choosing a broker over a subscription listing. Ask us the same questions.";

export const SHARE_ROLES = [
  ["selling", "Selling cemetery property"],
  ["buying", "Buying cemetery property"],
  ["helping", "Helping a parent or relative"],
] as const;
export type ShareRole = (typeof SHARE_ROLES)[number][0];

/** Cleans a visitor's account for storage; returns null when there is nothing worth saving. */
export function prepareScamReport(input: { role: ShareRole; company: string; story: string; email: string; consent: boolean }) {
  const story = input.story.trim();
  if (story.length < 10) return null;
  return {
    role: input.role,
    company: input.company.trim().slice(0, 200) || null,
    story: story.slice(0, 5000),
    email: input.email.trim().slice(0, 255) || null,
    consent_publish: input.consent,
  };
}

/** The link to share: it opens the homepage with the warning directly under the map. */
export const SCAM_ALERT_LINK = "/?view=scam-alert#scam-guide";
export const isScamAlertVisit = (search: string) => new URLSearchParams(search).get("view") === "scam-alert";
