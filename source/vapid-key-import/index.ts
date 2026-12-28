import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { isUncompressedPoint } from "@sharadox/web-push-web-library/point-check";
import { importP256PrivateKey } from "@sharadox/web-push-web-library/p-256-private-key-import";
import type { VapidKeys } from "@sharadox/web-push-web-library/vapid-key-create/type";
import type { VapidKeyPair } from "@sharadox/web-push-web-library/vapid-key-import/type";

const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" } as const;
const SIGNATURE = { name: "ECDSA", hash: "SHA-256" } as const;

/**
 * Reads VAPID keys from their base64url text into a signing key, checking their sizes and that the two halves are one
 * pair (a test signature), so a wrong secret fails at start-up rather than at every push service. Import once and
 * reuse the result.
 *
 * @example
 * import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";
 * const vapidKeys = await importVapidKeys({
 *   publicKey: process.env.WEB_PUSH_VAPID_PUBLIC_KEY!,
 *   privateKey: process.env.WEB_PUSH_VAPID_PRIVATE_KEY!,
 * });
 */
export async function importVapidKeys(keys: VapidKeys): Promise<VapidKeyPair> {
  const publicPoint = decodeBytes(keys.publicKey);
  if (!isUncompressedPoint(publicPoint))
    throw new Error("the VAPID public key must be a 65-byte uncompressed P-256 point");
  const scalar = decodeBytes(keys.privateKey);
  if (scalar.length !== 32) throw new Error("the VAPID private key must be a 32-byte P-256 scalar");
  const signingKey = importP256PrivateKey({
    publicKey: publicPoint,
    privateKey: scalar,
    algorithm: ALGORITHM,
    usages: ["sign"],
  });
  // WebCrypto may refuse a mismatched pair at import, or import it and sign what the public key can't verify.
  const matches = await (async () => {
    const [privateKey, publicKey] = await Promise.all([
      signingKey,
      crypto.subtle.importKey("raw", publicPoint, ALGORITHM, false, ["verify"]),
    ]);
    const probe = crypto.getRandomValues(new Uint8Array(32));
    const signature = await crypto.subtle.sign(SIGNATURE, privateKey, probe);
    return crypto.subtle.verify(SIGNATURE, publicKey, signature, probe);
  })().catch(() => false);
  if (!matches) throw new Error("the VAPID keys are not one pair");
  return { privateKey: await signingKey, publicKey: keys.publicKey };
}
