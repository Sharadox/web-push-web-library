import type { VapidKeys } from "@sharadox/web-push-web-library/vapid-key-create/type";
import { exportVapidKeys } from "@sharadox/web-push-web-library/vapid-key-export";

/**
 * Creates a new VAPID key pair (ECDSA on P-256, RFC 8292) with WebCrypto, as base64url text. Create one per
 * application and environment, store the private key as a secret, and give browsers the public key.
 *
 * @example
 * import { createVapidKeys } from "@sharadox/web-push-web-library/vapid-key-create";
 * const { publicKey, privateKey } = await createVapidKeys();
 */
export async function createVapidKeys(): Promise<VapidKeys> {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return exportVapidKeys(pair);
}
