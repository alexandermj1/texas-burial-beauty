import "@testing-library/jest-dom/vitest";
import { fixUndrawnSplits } from "@/lib/splitTest";

// The newer wording and layout tests draw at random; tests see the original unless they save a version themselves.
fixUndrawnSplits("A");

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
