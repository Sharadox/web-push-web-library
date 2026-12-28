import { expect, test } from "vitest";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { deriveContentKey } from "@sharadox/web-push-web-library/content-key-derive";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

test("derives RFC 8291 Appendix A's nonce, and a key that gives its ciphertext", async () => {
  const { key, nonce } = await deriveContentKey({
    // Appendix A's "Shared ECDH secret (ecdh_secret)".
    sharedSecret: decodeBytes("kyrL1jIIOHEzg3sM2ZWRHDRB62YACZhhSlknJ672kSs"),
    authenticationSecret: decodeBytes(RFC_8291_VECTOR.authenticationSecret),
    userAgentPublicKey: decodeBytes(RFC_8291_VECTOR.userAgentPublicKey),
    applicationServerPublicKey: decodeBytes(RFC_8291_VECTOR.applicationServerPublicKey),
    salt: decodeBytes(RFC_8291_VECTOR.salt),
  });
  expect(nonce).toEqual(decodeBytes(RFC_8291_VECTOR.nonce));
  const padded = new Uint8Array([...decodeBytes(RFC_8291_VECTOR.plaintext), 2]);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, padded));
  expect(ciphertext).toEqual(decodeBytes(RFC_8291_VECTOR.ciphertext));
  // And the same key, imported from Appendix A's CEK, encrypts the same way.
  const expected = await crypto.subtle.importKey(
    "raw",
    decodeBytes(RFC_8291_VECTOR.contentEncryptionKey),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  expect(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, expected, padded))).toEqual(
    ciphertext,
  );
});
