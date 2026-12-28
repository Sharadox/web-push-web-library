import { expect, test } from "vitest";
import { exportVapidKeys } from "@sharadox/web-push-web-library/vapid-key-export";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";
import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";

test("exports an extractable key pair as base64url", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const keys = await exportVapidKeys(pair);
  expect(decodeBytes(keys.publicKey)).toEqual(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
  const jsonWebKey = await crypto.subtle.exportKey("jwk", pair.privateKey);
  expect(keys.privateKey).toBe(jsonWebKey.d);
});

test("exports a known key exactly", async () => {
  const publicPoint = decodeBytes(RFC_8291_VECTOR.applicationServerPublicKey);
  const jsonWebKey = {
    kty: "EC",
    crv: "P-256",
    x: encodeBase64Url(publicPoint.slice(1, 33)),
    y: encodeBase64Url(publicPoint.slice(33)),
    d: RFC_8291_VECTOR.applicationServerPrivateKey,
  };
  const privateKey = await crypto.subtle.importKey("jwk", jsonWebKey, { name: "ECDSA", namedCurve: "P-256" }, true, [
    "sign",
  ]);
  const publicJsonWebKey = { kty: jsonWebKey.kty, crv: jsonWebKey.crv, x: jsonWebKey.x, y: jsonWebKey.y };
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    publicJsonWebKey,
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["verify"],
  );
  await expect(exportVapidKeys({ privateKey, publicKey })).resolves.toEqual({
    publicKey: RFC_8291_VECTOR.applicationServerPublicKey,
    privateKey: RFC_8291_VECTOR.applicationServerPrivateKey,
  });
});

test("refuses a private key it cannot read", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  await expect(exportVapidKeys(pair)).rejects.toThrow();
});
