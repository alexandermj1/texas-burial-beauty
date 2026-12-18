import { expect, test } from "bun:test";

import { kindOf } from "./kinds";

test("each listing wording gets the right picture", () => {
  expect(kindOf("2 burial plots")).toBe("plot");
  expect(kindOf("1 cremation niche")).toBe("niche");
  expect(kindOf("1 mausoleum crypt")).toBe("mausoleum");
  expect(kindOf("2 companion lawn crypts")).toBe("lawn-crypt");
  expect(kindOf("1 double-depth cryptorium")).toBe("lawn-crypt");
  expect(kindOf("", "Columbarium")).toBe("niche");
  expect(kindOf("", "")).toBe("plot");
});
