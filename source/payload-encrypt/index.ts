import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { deriveContentKey } from "@sharadox/web-push-web-library/content-key-derive";
import { importP256PrivateKey } from "@sharadox/web-push-web-library/p-256-private-key-import";
import { isUncompressedPoint } from "@sharadox/web-push-web-library/point-check";
import type { PayloadEncryptOptions } from "@sharadox/web-push-web-library/payload-encrypt/type";

const RECORD_SIZE = 4096;
const HEADER_SIZE = 86;
const TAG_SIZE = 16;
const ECDH = { name: "ECDH", namedCurve: "P-256" } as const;

/**
 * The largest payload every push service must accept (RFC 8291, Section 4): a 4096-byte message less its 86-byte
 * header, the 16-byte authentication tag and the padding delimiter.
 */
export const MAXIMUM_PAYLOAD_SIZE = RECORD_SIZE - HEADER_SIZE - TAG_SIZE - 1;

async function applicationServerKeys(ephemeralKeys: PayloadEncryptOptions["ephemeralKeys"]) {
  if (ephemeralKeys) {
    const publicKey = decodeBytes(ephemeralKeys.publicKey);
    const privateKey = await importP256PrivateKey({
      publicKey,
      privateKey: decodeBytes(ephemeralKeys.privateKey),
      algorithm: ECDH,
      usages: ["deriveBits"],
    });
    return { publicKey, privateKey };
  }
  const pair = await crypto.subtle.generateKey(ECDH, false, ["deriveBits"]);
  return {
    publicKey: new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)),
    privateKey: pair.privateKey,
  };
}

/**
 * Encrypts a push message for one subscription with the `aes128gcm` content coding (RFC 8291 on RFC 8188), all in
 * WebCrypto: a one-time ECDH P-256 key, HKDF-SHA-256 and AES-128-GCM, in one record of 4096 bytes. Gives the whole
 * request body: the header (salt, record size, the one-time public key), then the ciphertext. `sendNotification` does
 * this itself.
 *
 * @example
 * import { encryptPayload } from "@sharadox/web-push-web-library/payload-encrypt";
 * const body = await encryptPayload({ payload: JSON.stringify({ title: "Dentist" }), keys: subscription.keys });
 */
export async function encryptPayload({
  payload,
  keys,
  salt,
  ephemeralKeys,
}: PayloadEncryptOptions): Promise<Uint8Array<ArrayBuffer>> {
  const plaintext = typeof payload === "string" ? new TextEncoder().encode(payload) : payload;
  if (plaintext.length > MAXIMUM_PAYLOAD_SIZE) throw new Error(`the payload is over ${MAXIMUM_PAYLOAD_SIZE} bytes`);
  const userAgentPublicKey = decodeBytes(keys.p256dh);
  if (!isUncompressedPoint(userAgentPublicKey))
    throw new Error("the subscription's p256dh must be a 65-byte uncompressed P-256 point");
  const authenticationSecret = decodeBytes(keys.auth);
  if (authenticationSecret.length !== 16) throw new Error("the subscription's auth must be 16 bytes");
  const messageSalt = salt ? new Uint8Array(salt) : crypto.getRandomValues(new Uint8Array(16));
  if (messageSalt.length !== 16) throw new Error("the salt must be 16 bytes");

  const server = await applicationServerKeys(ephemeralKeys);
  const userAgentKey = await crypto.subtle.importKey("raw", userAgentPublicKey, ECDH, false, []);
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: userAgentKey }, server.privateKey, 256),
  );
  const { key, nonce } = await deriveContentKey({
    sharedSecret,
    authenticationSecret,
    userAgentPublicKey,
    applicationServerPublicKey: server.publicKey,
    salt: messageSalt,
  });
  const padded = new Uint8Array(plaintext.length + 1);
  padded.set(plaintext);
  padded[plaintext.length] = 2; // The last (and only) record's delimiter, with no padding after it.
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, padded));

  const body = new Uint8Array(HEADER_SIZE + ciphertext.length);
  body.set(messageSalt, 0);
  new DataView(body.buffer).setUint32(16, RECORD_SIZE);
  body[20] = server.publicKey.length;
  body.set(server.publicKey, 21);
  body.set(ciphertext, HEADER_SIZE);
  return body;
}
