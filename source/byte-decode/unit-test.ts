import { expect, test } from "vitest";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";

test("decodes base64url to bytes on their own buffer", () => {
  const bytes = decodeBytes("-_8");
  expect(bytes).toEqual(new Uint8Array([0xfb, 0xff]));
  expect(bytes.buffer).toBeInstanceOf(ArrayBuffer);
  expect(bytes.buffer.byteLength).toBe(2);
});

test("refuses anything else", () => {
  expect(() => decodeBytes("a+b/")).toThrow("not base64url");
});
