import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import type { P256PrivateKeyImportOptions } from "@sharadox/web-push-web-library/p-256-private-key-import/type";

/**
 * Imports a P-256 private key, never extractable, from its raw parts (the uncompressed public point and the 32-byte
 * scalar), the way Web Push stores them. WebCrypto has no raw import for private keys, so it goes through a JSON Web
 * Key.
 *
 * @example
 * const key = await importP256PrivateKey({
 *   publicKey,
 *   privateKey,
 *   algorithm: { name: "ECDSA", namedCurve: "P-256" },
 *   usages: ["sign"],
 * });
 */
export function importP256PrivateKey({
  publicKey,
  privateKey,
  algorithm,
  usages,
}: P256PrivateKeyImportOptions): Promise<CryptoKey> {
  const jsonWebKey: JsonWebKey = {
    kty: "EC",
    crv: "P-256",
    x: encodeBase64Url(publicKey.slice(1, 33)),
    y: encodeBase64Url(publicKey.slice(33, 65)),
    d: encodeBase64Url(privateKey),
  };
  return crypto.subtle.importKey("jwk", jsonWebKey, algorithm, false, usages);
}
