import { expect, test } from "vitest";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { importP256PrivateKey } from "@sharadox/web-push-web-library/p-256-private-key-import";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

test("imports RFC 8291's application server key for ECDH, unextractable", async () => {
  const key = await importP256PrivateKey({
    publicKey: decodeBytes(RFC_8291_VECTOR.applicationServerPublicKey),
    privateKey: decodeBytes(RFC_8291_VECTOR.applicationServerPrivateKey),
    algorithm: { name: "ECDH", namedCurve: "P-256" },
    usages: ["deriveBits"],
  });
  expect(key.type).toBe("private");
  expect(key.extractable).toBe(false);
  expect(key.algorithm).toEqual({ name: "ECDH", namedCurve: "P-256" });
});
