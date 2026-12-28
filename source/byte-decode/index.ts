import { decodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";

/**
 * Base64url text (no padding) to bytes on their own `ArrayBuffer`, the form WebCrypto's types take. Refuses
 * anything that is not base64url.
 *
 * @example
 * import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
 * await crypto.subtle.importKey("raw", decodeBytes(vapidPublicKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
 */
export function decodeBytes(text: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(decodeBase64Url(text));
}
