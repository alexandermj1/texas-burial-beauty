// Cemetery names as typed on the sales sheet, tidied for the Performance tab.
// Only spelling slips and the Forest Lawn park codes are merged; any other
// abbreviation is shown exactly as typed. agent_sales rows are never rewritten.

const ALIASES: Record<string, string> = {
  "fl cv": "Forest Lawn Covina Hills",
  "f cv": "Forest Lawn Covina Hills",
  "fl cy": "Forest Lawn Cypress",
  "fy cy": "Forest Lawn Cypress",
  "dfl cy": "Forest Lawn Cypress",
  "fl hh": "Forest Lawn Hollywood Hills",
  "fk hh": "Forest Lawn Hollywood Hills",
  "fl gl": "Forest Lawn Glendale",
  "fl lb": "Forest Lawn Long Beach",
  "fl cc": "Forest Lawn Cathedral City",
  westmisnter: "Westminster",
  westmnster: "Westminster",
  conejo: "Conejo Mountain",
  "conejo mountain": "Conejo Mountain",
  vahalla: "Valhalla",
  crestawn: "Crestlawn",
  "mt view sb": "Mountain View, SB",
  "mountain view sb": "Mountain View, SB",
  "desert calimesa": "Desert Lawn, Calimesa",
  "desert lawn calimesa": "Desert Lawn, Calimesa",
  "desert palmdale": "Desert Lawn, Palmdale",
  "desert lawn palmdale": "Desert Lawn, Palmdale",
};

/** Display name for a sheet cemetery, or null when the row has none. */
export const salesCemeteryName = (raw: string | null | undefined): string | null => {
  const typed = (raw ?? "").trim();
  if (!typed) return null;
  const key = typed.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ");
  return ALIASES[key] ?? typed;
};
