import type { ContentKey, ContentKeyDeriveOptions } from "@sharadox/web-push-web-library/content-key-derive/type";

const text = (value: string) => new TextEncoder().encode(value);
const join = (...parts: Uint8Array<ArrayBuffer>[]) => {
  const joined = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
};

async function hkdf(
  secret: Uint8Array<ArrayBuffer>,
  salt: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  bytes: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

/**
 * Derives a Web Push message's content encryption key and nonce with WebCrypto's HKDF (SHA-256): RFC 8291, Section
 * 3.4, first combining the ECDH secret with the authentication secret (`"WebPush: info" || 0x00 || ua_public ||
 * as_public`), then RFC 8188's key and nonce from the salt. The same for sending and receiving.
 *
 * @example
 * const { key, nonce } = await deriveContentKey({
 *   sharedSecret,
 *   authenticationSecret,
 *   userAgentPublicKey,
 *   applicationServerPublicKey,
 *   salt,
 * });
 */
export async function deriveContentKey({
  sharedSecret,
  authenticationSecret,
  userAgentPublicKey,
  applicationServerPublicKey,
  salt,
}: ContentKeyDeriveOptions): Promise<ContentKey> {
  const keyInfo = join(text("WebPush: info\0"), userAgentPublicKey, applicationServerPublicKey);
  const inputKeyingMaterial = await hkdf(sharedSecret, authenticationSecret, keyInfo, 32);
  const [contentEncryptionKey, nonce] = await Promise.all([
    hkdf(inputKeyingMaterial, salt, text("Content-Encoding: aes128gcm\0"), 16),
    hkdf(inputKeyingMaterial, salt, text("Content-Encoding: nonce\0"), 12),
  ]);
  const key = await crypto.subtle.importKey("raw", contentEncryptionKey, "AES-GCM", false, ["encrypt", "decrypt"]);
  return { key, nonce };
}
