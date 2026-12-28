import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import type { VapidClaims, VapidTokenCreateOptions } from "@sharadox/web-push-web-library/vapid-token-create/type";

const DAY = 24 * 60 * 60;
const encodeJson = (value: unknown) => encodeBase64Url(new TextEncoder().encode(JSON.stringify(value)));

/**
 * Signs a VAPID token (RFC 8292): a JWT `{ aud, exp, sub }` signed with ES256 by WebCrypto, for one push service's
 * origin. `sendNotification` makes one itself; this is for anything else that needs one.
 *
 * @example
 * import { createVapidToken } from "@sharadox/web-push-web-library/vapid-token-create";
 * const token = await createVapidToken({
 *   audience: subscription.endpoint,
 *   subject: "mailto:contact@example.com",
 *   keys: vapidKeys,
 * });
 * // Authorization: vapid t=<token>, k=<vapidKeys.publicKey>
 */
export async function createVapidToken({
  audience,
  subject,
  keys,
  lifetime = DAY / 2,
  now = new Date(),
}: VapidTokenCreateOptions): Promise<string> {
  const address = new URL(audience);
  if (address.protocol !== "https:") throw new Error("the VAPID audience must be an https address");
  if (!/^(mailto|https):/.test(subject)) throw new Error("the VAPID subject must be a mailto: or https: address");
  if (!Number.isInteger(lifetime) || lifetime < 1 || lifetime > DAY)
    throw new Error("the VAPID token's lifetime must be 1 to 86400 whole seconds");
  const claims: VapidClaims = { aud: address.origin, exp: Math.floor(now.getTime() / 1000) + lifetime, sub: subject };
  const unsigned = `${encodeJson({ typ: "JWT", alg: "ES256" })}.${encodeJson(claims)}`;
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    keys.privateKey,
    new TextEncoder().encode(unsigned),
  );
  return `${unsigned}.${encodeBase64Url(new Uint8Array(signature))}`;
}
