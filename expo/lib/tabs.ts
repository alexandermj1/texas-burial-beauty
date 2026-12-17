import type { AndroidSymbol, SFSymbol } from "expo-symbols";

// One list both tab layouts map over, so Quick view and the phones cannot drift apart.
export type AppTab = { name: string; title: string; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol };

// Ask sits in the middle, under the thumb, and opens straight onto the conversation.
export const tabs: AppTab[] = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "browse", title: "Browse", sf: { default: "square.grid.2x2", selected: "square.grid.2x2.fill" }, md: "grid_view" },
  { name: "ask", title: "Ask", sf: { default: "bubble.left", selected: "bubble.left.fill" }, md: "chat" },
  { name: "deals", title: "Deals", sf: { default: "doc.text", selected: "doc.text.fill" }, md: "description" },
  { name: "office", title: "Office", sf: { default: "building.2", selected: "building.2.fill" }, md: "apartment" },
];

export const accent = "#4a7c59";
export const accentTint = "#dbe8de";
