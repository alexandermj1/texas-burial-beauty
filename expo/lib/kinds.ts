export type Kind = "plot" | "lawn-crypt" | "mausoleum" | "niche";

/** Which of the four kinds of property a listing is, read from its wording the same way the office sheet names it. */
export function kindOf(property: string, propertyType = ""): Kind {
  const t = `${property} ${propertyType}`.toLowerCase();
  if (/niche|columbari/.test(t)) return "niche";
  if (/lawn crypt|cryptorium|double.?depth/.test(t)) return "lawn-crypt";
  if (/mausoleum|crypt/.test(t)) return "mausoleum";
  return "plot";
}

export const KIND_NAMES: Record<Kind, string> = { plot: "Burial plot", "lawn-crypt": "Lawn crypt", mausoleum: "Mausoleum crypt", niche: "Cremation niche" };
