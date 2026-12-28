import { expect, test } from "vitest";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { decryptPayload } from "@sharadox/web-push-web-library/payload-decrypt";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

const KEYS = {
  publicKey: RFC_8291_VECTOR.userAgentPublicKey,
  privateKey: RFC_8291_VECTOR.userAgentPrivateKey,
  authenticationSecret: RFC_8291_VECTOR.authenticationSecret,
};

test("opens RFC 8291's example message as the user agent", async () => {
  const plaintext = await decryptPayload({ body: decodeBytes(RFC_8291_VECTOR.body), keys: KEYS });
  expect(plaintext).toEqual(decodeBytes(RFC_8291_VECTOR.plaintext));
  expect(new TextDecoder().decode(plaintext)).toBe("When I grow up, I want to be a watermelon");
});

test("refuses a changed message", async () => {
  const body = decodeBytes(RFC_8291_VECTOR.body);
  body[100] = body[100]! ^ 1;
  await expect(decryptPayload({ body, keys: KEYS })).rejects.toThrow();
});

test("refuses a message too short for its header, or with a key that is not 65 bytes", async () => {
  await expect(decryptPayload({ body: new Uint8Array(20), keys: KEYS })).rejects.toThrow(
    "the message is not one aes128gcm record",
  );
  const body = decodeBytes(RFC_8291_VECTOR.body);
  body[20] = 64;
  await expect(decryptPayload({ body, keys: KEYS })).rejects.toThrow("the message is not one aes128gcm record");
});

test("refuses a record without the last record's delimiter", async () => {
  const body = decodeBytes(RFC_8291_VECTOR.body);
  // Re-encrypt the plaintext with a 0x01 delimiter (not the last record) under the RFC's own key and nonce.
  const key = await crypto.subtle.importKey("raw", decodeBytes("oIhVW04MRdy2XN9CiKLxTg"), "AES-GCM", false, [
    "encrypt",
  ]);
  const padded = new Uint8Array([...decodeBytes(RFC_8291_VECTOR.plaintext), 1]);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: decodeBytes("4h_95klXJ5E_qnoN") }, key, padded),
  );
  const changed = new Uint8Array([...body.slice(0, 86), ...ciphertext]);
  await expect(decryptPayload({ body: changed, keys: KEYS })).rejects.toThrow(
    "the message is not one aes128gcm record",
  );
  const empty = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: decodeBytes("4h_95klXJ5E_qnoN") }, key, new Uint8Array(3)),
  );
  await expect(decryptPayload({ body: new Uint8Array([...body.slice(0, 86), ...empty]), keys: KEYS })).rejects.toThrow(
    "the message is not one aes128gcm record",
  );
});
