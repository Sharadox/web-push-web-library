import { expect, test } from "vitest";
import { isUncompressedPoint } from "@sharadox/web-push-web-library/point-check";

test("knows an uncompressed P-256 point by its size and first byte", () => {
  expect(isUncompressedPoint(new Uint8Array(65).fill(4))).toBe(true);
  expect(isUncompressedPoint(new Uint8Array(65).fill(2))).toBe(false);
  expect(isUncompressedPoint(new Uint8Array(33).fill(4))).toBe(false);
});
