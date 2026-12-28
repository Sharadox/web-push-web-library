import { expect, test } from "vitest";
import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";
import { createVapidKeys } from "@sharadox/web-push-web-library/vapid-key-create";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

const KNOWN = {
  publicKey: RFC_8291_VECTOR.applicationServerPublicKey,
  privateKey: RFC_8291_VECTOR.applicationServerPrivateKey,
};

test("imports base64url keys as a private signing key and the public key's text", async () => {
  const pair = await importVapidKeys(KNOWN);
  expect(pair.publicKey).toBe(KNOWN.publicKey);
  expect(pair.privateKey.type).toBe("private");
  expect(pair.privateKey.extractable).toBe(false);
  expect(pair.privateKey.usages).toEqual(["sign"]);
});

test("refuses a public key of the wrong length or form", async () => {
  await expect(importVapidKeys({ ...KNOWN, publicKey: KNOWN.publicKey.slice(0, 40) })).rejects.toThrow(
    "the VAPID public key must be a 65-byte uncompressed P-256 point",
  );
  const compressed = "Ag" + KNOWN.publicKey.slice(2);
  await expect(importVapidKeys({ ...KNOWN, publicKey: compressed })).rejects.toThrow(
    "the VAPID public key must be a 65-byte uncompressed P-256 point",
  );
  await expect(importVapidKeys({ ...KNOWN, publicKey: "not base64url!" })).rejects.toThrow("not base64url");
});

test("refuses a private key of the wrong length", async () => {
  await expect(importVapidKeys({ ...KNOWN, privateKey: "AAAA" })).rejects.toThrow(
    "the VAPID private key must be a 32-byte P-256 scalar",
  );
});

test("refuses keys that are not one pair", async () => {
  const other = await createVapidKeys();
  await expect(importVapidKeys({ ...KNOWN, privateKey: other.privateKey })).rejects.toThrow(
    "the VAPID keys are not one pair",
  );
});
