import { describe, expect, it } from "vitest";
import { tailwindV3ParityCss } from "../../vite-plugins/tailwindV3Parity";

describe("Tailwind v3 parity for spacing, dividers and gradients", () => {
  it("puts space-y on every child after the first, as margin-top", () => {
    const out = tailwindV3ParityCss(
      ":where(.space-y-4>:not(:last-child)){--tw-space-y-reverse:0;margin-block-start:calc(calc(var(--spacing) * 4) * var(--tw-space-y-reverse));margin-block-end:calc(calc(var(--spacing) * 4) * calc(1 - var(--tw-space-y-reverse)))}",
    );
    expect(out).toBe(
      ".space-y-4 > :not([hidden]) ~ :not([hidden]){--tw-space-y-reverse:0;margin-bottom:calc(calc(var(--spacing) * 4) * var(--tw-space-y-reverse));margin-top:calc(calc(var(--spacing) * 4) * calc(1 - var(--tw-space-y-reverse)))}",
    );
  });

  it("puts space-x on every child after the first, as margin-left", () => {
    const out = tailwindV3ParityCss(
      ":where(.space-x-2 > :not(:last-child)) {\n  --tw-space-x-reverse: 0;\n  margin-inline-start: calc(8px * var(--tw-space-x-reverse));\n  margin-inline-end: calc(8px * calc(1 - var(--tw-space-x-reverse)));\n}",
    );
    expect(out).toContain(".space-x-2 > :not([hidden]) ~ :not([hidden])");
    expect(out).toContain("margin-left: calc(8px * calc(1 - var(--tw-space-x-reverse)))");
    expect(out).toContain("margin-right: calc(8px * var(--tw-space-x-reverse))");
  });

  it("draws divide-y lines on the top edge of following children", () => {
    const out = tailwindV3ParityCss(
      ":where(.divide-y>:not(:last-child)){--tw-divide-y-reverse:0;border-top-width:calc(1px * var(--tw-divide-y-reverse));border-bottom-width:calc(1px * calc(1 - var(--tw-divide-y-reverse)))}",
    );
    expect(out).toContain("border-top-width:calc(1px * calc(1 - var(--tw-divide-y-reverse)))");
    expect(out).toContain("border-bottom-width:calc(1px * var(--tw-divide-y-reverse))");
  });

  it("rewrites every selector of a shared divide colour rule", () => {
    const out = tailwindV3ParityCss(
      ":where(.divide-border>:not(:last-child)),:where(.md\\:divide-border>:not(:last-child)){border-color:hsl(var(--border))}",
    );
    expect(out).toBe(
      ".divide-border > :not([hidden]) ~ :not([hidden]),.md\\:divide-border > :not([hidden]) ~ :not([hidden]){border-color:hsl(var(--border))}",
    );
  });

  it("blends bg-gradient-to-* in sRGB, including on pseudo-elements", () => {
    const out = tailwindV3ParityCss(
      ".bg-gradient-to-r{--tw-gradient-position:to right in oklab;background-image:linear-gradient(var(--tw-gradient-stops))}.before\\:bg-gradient-to-b:before{content:var(--tw-content);--tw-gradient-position:to bottom in oklab}",
    );
    expect(out).not.toContain("in oklab");
    expect(out).toContain("--tw-gradient-position:to right;");
    expect(out).toContain("--tw-gradient-position:to bottom}");
  });

  it("leaves unrelated CSS untouched", () => {
    const css = ".a>:not(:last-child){color:red}.bg-linear-to-r{--tw-gradient-position:to right in oklab}";
    expect(tailwindV3ParityCss(css)).toBe(css);
  });
});
