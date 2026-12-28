import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import type { VapidKeys } from "@sharadox/web-push-web-library/vapid-key-create/type";

/**
 * Writes an extractable P-256 key pair as VAPID text: the raw uncompressed public point and the private scalar `d`,
 * both base64url.
 *
 * @example
 * const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
 * const keys = await exportVapidKeys(pair); // { publicKey: "BP4z…", privateKey: "yfWP…" }
 */
export async function exportVapidKeys(pair: CryptoKeyPair): Promise<VapidKeys> {
  const [publicKey, privateKey] = await Promise.all([
    crypto.subtle.exportKey("raw", pair.publicKey),
    crypto.subtle.exportKey("jwk", pair.privateKey),
  ]);
  return { publicKey: encodeBase64Url(new Uint8Array(publicKey)), privateKey: privateKey.d! };
}
