import { expect, test } from "vitest";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { createVapidKeys } from "@sharadox/web-push-web-library/vapid-key-create";
import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";

test("creates a P-256 key pair as base64url: a 65-byte uncompressed public point and a 32-byte private scalar", async () => {
  const keys = await createVapidKeys();
  const publicKey = decodeBytes(keys.publicKey);
  expect(publicKey).toHaveLength(65);
  expect(publicKey[0]).toBe(4);
  expect(decodeBytes(keys.privateKey)).toHaveLength(32);
  await expect(importVapidKeys(keys)).resolves.toMatchObject({ publicKey: keys.publicKey });
});

test("every pair is new", async () => {
  const [first, second] = await Promise.all([createVapidKeys(), createVapidKeys()]);
  expect(first.privateKey).not.toBe(second.privateKey);
});
