import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { deriveContentKey } from "@sharadox/web-push-web-library/content-key-derive";
import { importP256PrivateKey } from "@sharadox/web-push-web-library/p-256-private-key-import";
import type { PayloadDecryptOptions } from "@sharadox/web-push-web-library/payload-decrypt/type";

const ECDH = { name: "ECDH", namedCurve: "P-256" } as const;
const HEADER_SIZE = 86;

/**
 * Opens a single-record `aes128gcm` push message as the user agent would (RFC 8291, RFC 8188). Browsers do this
 * themselves; it is here for tests and test push services, to check what an application sends.
 *
 * @example
 * import { decryptPayload } from "@sharadox/web-push-web-library/payload-decrypt";
 * const text = new TextDecoder().decode(await decryptPayload({ body, keys: testUserAgentKeys }));
 */
export async function decryptPayload({ body, keys }: PayloadDecryptOptions): Promise<Uint8Array> {
  if (body.length < HEADER_SIZE + 17 || body[20] !== 65) throw new Error("the message is not one aes128gcm record");
  const salt = body.slice(0, 16);
  const applicationServerPublicKey = body.slice(21, HEADER_SIZE);
  const userAgentPublicKey = decodeBytes(keys.publicKey);
  const privateKey = await importP256PrivateKey({
    publicKey: userAgentPublicKey,
    privateKey: decodeBytes(keys.privateKey),
    algorithm: ECDH,
    usages: ["deriveBits"],
  });
  const serverKey = await crypto.subtle.importKey("raw", applicationServerPublicKey, ECDH, false, []);
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: serverKey }, privateKey, 256),
  );
  const { key, nonce } = await deriveContentKey({
    sharedSecret,
    authenticationSecret: decodeBytes(keys.authenticationSecret),
    userAgentPublicKey,
    applicationServerPublicKey,
    salt,
  });
  const padded = new Uint8Array(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, body.slice(HEADER_SIZE)),
  );
  let end = padded.length - 1;
  while (end >= 0 && padded[end] === 0) end--;
  if (end < 0 || padded[end] !== 2) throw new Error("the message is not one aes128gcm record");
  return padded.slice(0, end);
}
