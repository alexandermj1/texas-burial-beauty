/**
 * Mortuary partners shown on the admin Performance tab.
 * Keyed by the name used in the sales sheet (agent_sales.agent_name).
 * Brand colours here belong to the partner, not to our theme.
 */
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
  SCFDI: {
    displayName: "GG Affordable Mortuary",
    mark: "GG",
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

/** Name to show for a seller on the Performance tab. */
export const sellerDisplayName = (sheetName: string): string => MORTUARY_BRANDS[sheetName]?.displayName ?? sheetName;
