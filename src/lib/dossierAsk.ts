/** A garden, section or kind of space a visitor picked on a cemetery page, handed to that page's buyer form. */
export interface DossierAsk {
  note: string;
  quantity?: string;
  propertyType?: "plot" | "niche" | "crypt";
}

const EVENT = "dossier:ask";

/** Fill the buyer form with what the visitor picked and bring the form into view. */
export const askAbout = (ask: DossierAsk) => {
  window.dispatchEvent(new CustomEvent<DossierAsk>(EVENT, { detail: ask }));
  document.getElementById("buy")?.scrollIntoView({ behavior: "smooth", block: "start" });
};

export const onAsk = (handler: (ask: DossierAsk) => void) => {
  const listener = (e: Event) => handler((e as CustomEvent<DossierAsk>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
};
