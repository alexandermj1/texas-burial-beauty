import { expect, test } from "bun:test";

import { priceBeforeFee } from "./format";

test("a card shows the price without the transfer fee, then with it added", () => {
  expect(priceBeforeFee(3295, 495)).toBe(2800);
  expect(priceBeforeFee(3295, 495) + 495).toBe(3295);
});

test("a plot with no fee on file keeps its price", () => {
  expect(priceBeforeFee(3295, null)).toBe(3295);
});
