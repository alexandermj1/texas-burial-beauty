/**
 * Mortuary partners shown on the admin Performance tab.
 * Keyed by the name used in the sales sheet (agent_sales.agent_name).
 * Brand colours here belong to the partner, not to our theme.
 */
import guerraLogo from "@/assets/mortuary-partners/guerra-gutierrez.png.asset.json";

export interface MortuaryBrand {
  /** Full trading name shown on the card. */
  displayName: string;
  /** Short text for the brand tile when there is no logo image. */
  mark: string;
  /** Optional logo image URL; when absent the tile shows `mark`. */
  logoUrl?: string;
  /** Partner brand colours for the tile. */
  tileBg: string;
  tileFg: string;
  /** Use the serif face for the tile wordmark. */
  serif?: boolean;
}

export const MORTUARY_BRANDS: Record<string, MortuaryBrand> = {
  // Owner-confirmed: SCFDI is Armando; Affordable Mortuary is entered on the sheet as Billy Pratt.
  SCFDI: {
    displayName: "SCFDI (Armando)",
    mark: "SC",
    tileBg: "#1f3a5f",
    tileFg: "#ffffff",
  },
  "Billy Pratt": {
    displayName: "Affordable Mortuary · San Bernardino",
    mark: "AM",
    tileBg: "#1f3a5f",
    tileFg: "#ffffff",
  },
  "Gutierrez Mortuary": {
    displayName: "Guerra Gutierrez Mortuary",
    mark: "GG",
    logoUrl: guerraLogo.url,
    tileBg: "#1f3a5f",
    tileFg: "#ffffff",
  },
  McKays: {
    displayName: "McKay's Mortuaries",
    mark: "McKay's",
    tileBg: "#7f8c5a",
    tileFg: "#ffffff",
    serif: true,
  },
};

export const mortuaryBrand = (sheetName: string): MortuaryBrand | undefined => MORTUARY_BRANDS[sheetName];

/** Confirmed sheet aliases; preserve the imported name in stored sales. */
export const salesAgentKey = (sheetName: string): string =>
  sheetName.trim().toLowerCase() === "joe" ? "Joe Negrete" : sheetName;

/** Name to show for a seller on the Performance tab. */
export const sellerDisplayName = (sheetName: string): string => MORTUARY_BRANDS[sheetName]?.displayName ?? salesAgentKey(sheetName);
