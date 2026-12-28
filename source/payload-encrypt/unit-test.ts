import { expect, test } from "vitest";
import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { encryptPayload, MAXIMUM_PAYLOAD_SIZE } from "@sharadox/web-push-web-library/payload-encrypt";
import { decryptPayload } from "@sharadox/web-push-web-library/payload-decrypt";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

const SUBSCRIPTION_KEYS = { p256dh: RFC_8291_VECTOR.userAgentPublicKey, auth: RFC_8291_VECTOR.authenticationSecret };
const USER_AGENT_KEYS = {
  publicKey: RFC_8291_VECTOR.userAgentPublicKey,
  privateKey: RFC_8291_VECTOR.userAgentPrivateKey,
  authenticationSecret: RFC_8291_VECTOR.authenticationSecret,
};

test("gives exactly RFC 8291's example message from its fixed keys, salt and plaintext", async () => {
  const body = await encryptPayload({
    payload: decodeBytes(RFC_8291_VECTOR.plaintext),
    keys: SUBSCRIPTION_KEYS,
    salt: decodeBytes(RFC_8291_VECTOR.salt),
    ephemeralKeys: {
      publicKey: RFC_8291_VECTOR.applicationServerPublicKey,
      privateKey: RFC_8291_VECTOR.applicationServerPrivateKey,
    },
  });
  expect(encodeBase64Url(body.slice(0, 86))).toBe(RFC_8291_VECTOR.header);
  expect(encodeBase64Url(body.slice(86))).toBe(RFC_8291_VECTOR.ciphertext);
  expect(encodeBase64Url(body)).toBe(RFC_8291_VECTOR.body);
  // 86 header bytes and 41 + 1 + 16 record bytes. Section 5 prints "Content-Length: 145", but its own body is 144
  // bytes long: the body, which this test matches byte for byte, is what counts.
  expect(body).toHaveLength(144);
});

test("encrypts text as UTF-8 with a new salt and key each time, which the user agent opens", async () => {
  const first = await encryptPayload({
    payload: "When I grow up, I want to be a watermelon 🍉",
    keys: SUBSCRIPTION_KEYS,
  });
  const second = await encryptPayload({
    payload: "When I grow up, I want to be a watermelon 🍉",
    keys: SUBSCRIPTION_KEYS,
  });
  expect(encodeBase64Url(first)).not.toBe(encodeBase64Url(second));
  expect(new TextDecoder().decode(await decryptPayload({ body: first, keys: USER_AGENT_KEYS }))).toBe(
    "When I grow up, I want to be a watermelon 🍉",
  );
});

test("takes the largest payload a push service must accept, and refuses one byte more", async () => {
  expect(MAXIMUM_PAYLOAD_SIZE).toBe(3993);
  const largest = new Uint8Array(MAXIMUM_PAYLOAD_SIZE).fill(7);
  const body = await encryptPayload({ payload: largest, keys: SUBSCRIPTION_KEYS });
  expect(body).toHaveLength(4096);
  expect(await decryptPayload({ body, keys: USER_AGENT_KEYS })).toEqual(largest);
  await expect(
    encryptPayload({ payload: new Uint8Array(MAXIMUM_PAYLOAD_SIZE + 1), keys: SUBSCRIPTION_KEYS }),
  ).rejects.toThrow("the payload is over 3993 bytes");
});

test("refuses subscription keys of the wrong size, and a salt that is not 16 bytes", async () => {
  await expect(
    encryptPayload({ payload: "x", keys: { ...SUBSCRIPTION_KEYS, auth: encodeBase64Url(new Uint8Array(8)) } }),
  ).rejects.toThrow("the subscription's auth must be 16 bytes");
  await expect(
    encryptPayload({ payload: "x", keys: { ...SUBSCRIPTION_KEYS, p256dh: encodeBase64Url(new Uint8Array(64)) } }),
  ).rejects.toThrow("the subscription's p256dh must be a 65-byte uncompressed P-256 point");
  await expect(encryptPayload({ payload: "x", keys: SUBSCRIPTION_KEYS, salt: new Uint8Array(15) })).rejects.toThrow(
    "the salt must be 16 bytes",
  );
});
