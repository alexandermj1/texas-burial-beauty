// Content and small rules for the cemetery plot scam guide.
// Seller accounts are quoted verbatim from The Cemetery Exchange's public
// scam alert list; alleged scammers are never named here.

export const SCAM_GUIDE_PATH = "/cemetery-plot-scams";

export const SCAM_GUIDE_SEO = {
  title: "Cemetery Plot Scams: A Guide for Seniors & Families",
  description:
    "How cemetery plot scams work, in plain English: fake checks, text-only buyers, fees that keep running, and who to call. Free to print and share.",
};

export const SOURCES = {
  cemeteryExchange: "https://thecemeteryexchange.com/scamalerts.htm",
  ftcFakeChecks: "https://consumer.ftc.gov/articles/how-spot-avoid-and-report-fake-check-scams",
  ftcOlderAdults:
    "https://www.ftc.gov/news-events/news/press-releases/2026/10/ftc-issues-annual-report-congress-agencys-actions-protect-older-adults",
  ftcSpamTexts: "https://consumer.ftc.gov/articles/how-recognize-and-report-spam-text-messages",
  ftcReport: "https://reportfraud.ftc.gov/",
  aarpHelpline: "https://www.aarp.org/money/scams-fraud/helpline/",
  aarpSelling: "https://www.aarp.org/money/personal-finance/how-to-sell-uneeded-burial-plot/",
  elderHotline: "https://ovc.ojp.gov/program/stop-elder-fraud/providing-help-restoring-hope",
  texasAg: "https://www.texasattorneygeneral.gov/consumer-protection/file-consumer-complaint",
  texasBanking: "https://www.dob.texas.gov/cemetery-prepaid-funeral-services/how-file-complaint",
  ic3: "https://www.ic3.gov/",
  texasCemeteryLaw: "https://statutes.capitol.texas.gov/Docs/HS/htm/HS.711.htm#711.0381",
} as const;

export interface SellerReport {
  quote: string;
  context: string;
}

/** Verbatim excerpts from seller reports published on The Cemetery Exchange's scam alert list. */
export const SELLER_REPORTS = {
  overpaidCheck: {
    quote:
      "I received the cashier's check on 4/20/26 by USPS Priority Mail that was $1950 more than my asking price for the plot and he said he made an error that the amount was to be separate as the amount to be paid to the funeral director.",
    context: "A seller with a plot at a Dallas cemetery, April 2026",
  },
  bankAdvice: {
    quote:
      "I received the cashier's check and took it to the bank on 4/21/26 and explained the situation. The bank advised me to tear up the check since it is more than the amount I have requested, that this is a scam where the person collects the difference of the money and the cashier's check will not clear.",
    context: "The same seller, the next day",
  },
  foundTooLate: {
    quote:
      "I was unaware of it at first, but after receiving a check and it turned out to be fraudulent I googled the number and found their number on your suspect list.",
    context: "A seller who was contacted by text",
  },
  textOnly: {
    quote:
      "He would only communicate with me by text, even though I asked him several times to call me. He claims he is out of town on a business trip and that we can meet when he returns. He just wants to bury his mom.",
    context: "A seller with a plot at a Dallas cemetery, April 2026",
  },
  considerItSold: {
    quote:
      "She stated to consider the plot sold and not to bother with other buyers (which was odd) I several times repeated the asking price. She stated she would have her secretary send a Cashiers check.",
    context: "A seller told the buyer was hard of hearing and could not use the phone",
  },
  takeItToTheCemetery: {
    quote:
      "I never gave him my address. Once I told him to take the cashier's check to the cemetery, he disconnected his phone and didn't email anymore.",
    context: "A seller who asked for the payment to go through the cemetery",
  },
} satisfies Record<string, SellerReport>;

/** Wording taken from messages sellers reported; each line shows one warning sign. */
export const MESSAGE_ANATOMY = [
  {
    text: "I am highly and urgently interested in your Cemetery plot you have for sale. Please confirm if the plot is still available and ready for transfer.",
    flag: "Urgent, and no questions",
    note: "A real buyer asks where the space is, who it is next to and what the cemetery charges. This message could be sent to anyone.",
  },
  {
    text: "I'm currently outside the country, but I'm able to complete the transaction remotely and provide all required documents.",
    flag: "Cannot meet or call",
    note: "There is always a reason they cannot speak by phone or come to the cemetery office.",
  },
  {
    text: "Will be needing your full name, address, bank name, phone number and memo for it.",
    flag: "Asks for your bank",
    note: "Nobody needs the name of your bank to write you a check.",
  },
  {
    text: "Please deposit everything and removed what we agreed on then you'd please help me send the rest for coffin burial service fee and all.",
    flag: "Send back the difference",
    note: "This is the whole purpose of the scam. The check is worthless; the money you send back is real.",
  },
] as const;

export const WARNING_SIGNS = [
  "They contacted me only by text or email and will not speak on the phone.",
  "They say they are out of town, overseas, or cannot come to the cemetery.",
  "They agreed to my price straight away without asking about the plot.",
  "They want to send a check for more than the price.",
  "They asked me to send some money back, or pass it on to someone else.",
  "They asked for my bank's name, my Social Security number or a copy of my deed.",
  "They told me not to involve the cemetery, or said they would handle the transfer later.",
  "They asked me to pay by wire, gift card, cryptocurrency or a payment app.",
  "They called me out of the blue saying a buyer is already waiting.",
  "They are pressing me to decide today.",
] as const;

export type FeePeriod = "month" | "year";

/** Total paid for a listing that charges a repeating fee, over a number of months listed. */
export function recurringListingCost(fee: number, period: FeePeriod, monthsListed: number): number {
  if (!Number.isFinite(fee) || !Number.isFinite(monthsListed) || fee <= 0 || monthsListed <= 0) return 0;
  const charges = period === "month" ? Math.ceil(monthsListed) : Math.ceil(monthsListed / 12);
  return Math.round(fee * charges * 100) / 100;
}

export function checkerAdvice(ticked: number): { level: "none" | "pause" | "stop"; headline: string; body: string } {
  if (ticked <= 0)
    return {
      level: "none",
      headline: "Tick anything that sounds familiar.",
      body: "Even if nothing here applies, finish the sale at the cemetery office and wait for the cemetery to record it.",
    };
  if (ticked === 1)
    return {
      level: "pause",
      headline: "Pause before you go any further.",
      body: "One sign alone does not prove a scam, but it is reason enough to slow down. Send no money and share no details until you have spoken with the cemetery office or someone you trust.",
    };
  return {
    level: "stop",
    headline: "Stop. This matches the pattern of a scam.",
    body: "Do not deposit a check, do not send money and do not share any more details. Call one of the free helplines below and talk it through before you reply.",
  };
}

export const SCAM_FAQS = [
  {
    q: "How do I know if a cemetery plot buyer is genuine?",
    a: "A genuine buyer will speak with you by phone, ask ordinary questions about the plot, pay the agreed price and no more, and complete the transfer at or through the cemetery office. A buyer who will only text, cannot meet, sends too much money or wants to leave the cemetery out of it is showing the usual signs of a scam.",
  },
  {
    q: "The bank says the check has cleared. Is it safe to send money back?",
    a: "No. The Federal Trade Commission explains that banks must make deposited funds available quickly, but a fake check can take weeks to be discovered. If the check is later returned, the bank takes the money back from you, including anything you sent on to someone else.",
  },
  {
    q: "Is it a scam if a company charges a fee to list my plot?",
    a: "Not by itself. Many honest listing websites and brokers charge a fee, and Texas Cemetery Brokers charges a one-time listing fee too. What matters is that you understand what you pay, whether the fee repeats, what happens if the plot does not sell and how you cancel. Be far more careful with anyone who calls you unexpectedly claiming a buyer is waiting and asks for payment by wire, gift card or cryptocurrency.",
  },
  {
    q: "Who can I call for free advice about a possible scam?",
    a: "The AARP Fraud Watch Network Helpline is 877-908-3360, Monday to Friday, 8 a.m. to 8 p.m. Eastern. The U.S. Department of Justice's National Elder Fraud Hotline is 833-372-8311, Monday to Friday, 10 a.m. to 6 p.m. Eastern. In Texas, the Attorney General's Consumer Protection Hotline is 800-621-0508.",
  },
  {
    q: "I already sent money. What should I do?",
    a: "Call your bank straight away using the number on the back of your card and tell them it was a scam. Then report it at ReportFraud.ftc.gov and to your local police. Acting quickly gives the best chance of stopping a payment. It can happen to anyone, and reporting it helps protect the next person.",
  },
  {
    q: "May I print or share this guide?",
    a: "Yes. This guide is free to print, share, quote and link to. Senior centers, congregations, libraries and newsletters are welcome to use it with credit to Texas Cemetery Brokers.",
  },
] as const;


/**
 * PLACEHOLDER stories written by us until the owner supplies real accounts.
 * They are shown with an "Illustrative example" label. When a real account
 * replaces one, set `real: true` and fill in who said it.
 */
export const OWN_STORIES = [
  {
    real: false,
    who: "A retired teacher selling two spaces in Dallas",
    title: "The check that was $2,400 too generous",
    quote:
      "He never once asked which garden the spaces were in. He just said yes to the price and told me a check was on its way. When it came it was for far more than we agreed, and he wanted the extra sent to his 'shipping agent'. My daughter said, Mom, why would a grave need a shipping agent? That was the end of that.",
  },
  {
    real: false,
    who: "A widower in Houston who inherited his parents' plots",
    title: "Three years of small payments",
    quote:
      "Nobody cheated me. I signed up, I paid every month, and every month I told myself this might be the one. It was only when I added it up at the kitchen table that I saw I had spent more on the listing than I was likely to clear on the plot.",
  },
  {
    real: false,
    who: "A daughter helping her mother in San Antonio",
    title: "The buyer who could not come to the office",
    quote:
      "I told him we would be glad to sell and that the cemetery office was open Tuesday to Saturday. He had four different reasons why that would not work. A real family would have been relieved to do it properly.",
  },
] as const;

/** Credit line for material taken from The Cemetery Exchange's public scam alert list. Named, not linked. */
export const EVIDENCE_CREDIT = "Published by The Cemetery Exchange on its public scam alert list (thecemeteryexchange.com)";

/** Real scam material sellers sent to The Cemetery Exchange. Private names, numbers and account details are covered in the images. */
export const EVIDENCE = [
  {
    key: "text",
    title: "The text message",
    note: "Out of town on business, and wants to pay now and “follow up with the cemetery later”.",
    alt: "Screenshot of a text message from a stranger who says he is out of town and asks to pay for a burial space before any deed transfer at the cemetery. The sender's number and name are covered.",
  },
  {
    key: "check",
    title: "The cashier’s check",
    note: "It looks genuine. It was written for more than the seller’s asking price, and the seller’s bank said to tear it up.",
    alt: "Photograph of a counterfeit cashier's check for $5,250.00. The payee, check number and signature are covered.",
  },
  {
    key: "email",
    title: "The email",
    note: "Agrees to the price at once, will pay only by cashier’s check, and asks for the seller’s full details.",
    alt: "Screenshot of an email accepting a $7,000 asking price, offering a cashier's check and asking for the seller's name, address and cell phone. The sender's name is covered.",
  },
] as const;

export type EvidenceKey = (typeof EVIDENCE)[number]["key"];
