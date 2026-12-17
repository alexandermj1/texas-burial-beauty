import type { Plugin } from "vite";

/**
 * Keeps three Tailwind v3 behaviours the site was designed against. Tailwind v4 changed them
 * in its generated CSS, and they cannot be restored from src/styles.css because a custom
 * utility is emitted alongside the built-in one instead of replacing it.
 *
 * 1. space-x-* / space-y-*: v3 put the gap on every child after the first, with enough weight
 *    to win over a child's own margin class. v4 puts it on every child but the last, with no
 *    weight, so a child's own mt-* / mb-* stacks with it or cancels it.
 * 2. divide-x / divide-y (width, colour, style): same change of which child carries the line.
 * 3. bg-gradient-to-*: v3 blended colours in sRGB; v4 blends in OKLab, which shifts the
 *    middle of every gradient.
 *
 * The build fails loudly if Tailwind's output stops matching these patterns, so a Tailwind
 * upgrade cannot silently bring the v4 behaviour back.
 */
// One rule, possibly with several selectors, each of the form :where(<parent> > :not(:last-child)).
// Tailwind's build output is minified and its dev output is not, so spacing is optional.
const CHILD_SELECTOR = /:where\(([^{}]+?)\s*>\s*:not\(:last-child\)\)/g;
const CHILD_RULE = /((?::where\([^{}]+?\s*>\s*:not\(:last-child\)\)\s*,?\s*)+)\{([^{}]*)\}/g;

const RENAMES: Array<[RegExp, string]> = [
  [/\bmargin-block-start:/g, "margin-bottom:"],
  [/\bmargin-block-end:/g, "margin-top:"],
  [/\bmargin-inline-start:/g, "margin-right:"],
  [/\bmargin-inline-end:/g, "margin-left:"],
  [/\bborder-inline-start-width:/g, "border-right-width:"],
  [/\bborder-inline-end-width:/g, "border-left-width:"],
];

function rewriteChildBody(body: string): string {
  let out = body;
  for (const [from, to] of RENAMES) out = out.replace(from, to);
  // divide-y: swap which edge carries the line.
  if (/--tw-divide-y-reverse/.test(out)) {
    out = out
      .replace(/\bborder-top-width:/g, "border-TMP-width:")
      .replace(/\bborder-bottom-width:/g, "border-top-width:")
      .replace(/\bborder-TMP-width:/g, "border-bottom-width:");
  }
  return out;
}

const OKLAB_GRADIENT = /(bg-gradient-to-[^{}]*\{[^{}]*?--tw-gradient-position:[^;{}]*?) in oklab(?=\s*[;}])/g;

export function tailwindV3ParityCss(css: string): string {
  let out = css.replace(CHILD_RULE, (_m, selectors: string, body: string) => {
    const rewritten = selectors.replace(
      CHILD_SELECTOR,
      (_s, parent: string) => `${parent.trim()} > :not([hidden]) ~ :not([hidden])`,
    );
    return `${rewritten}{${rewriteChildBody(body)}}`;
  });
  out = out.replace(OKLAB_GRADIENT, "$1");
  if (/>\s*:not\(:last-child\)\)[^{}]*\{[^{}]*--tw-(space|divide)-/.test(out)) {
    throw new Error(
      "tailwindV3Parity: Tailwind emitted a space/divide rule this plugin did not rewrite. Update vite-plugins/tailwindV3Parity.ts before shipping.",
    );
  }
  if (/bg-gradient-to-[^{}]*\{[^{}]*--tw-gradient-position:[^;{}]* in oklab/.test(out)) {
    throw new Error(
      "tailwindV3Parity: a bg-gradient-to-* rule still blends in OKLab. Update vite-plugins/tailwindV3Parity.ts before shipping.",
    );
  }
  return out;
}

export function tailwindV3Parity(): Plugin {
  return {
    name: "tailwind-v3-parity",
    transform(code, id) {
      const file = id.split("?")[0] ?? id;
      if (!file.endsWith(".css") || !code.includes("--tw-")) return null;
      return { code: tailwindV3ParityCss(code), map: null };
    },
  };
}
