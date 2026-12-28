import { decodeBase64Url, encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { isUncompressedPoint } from "@sharadox/web-push-web-library/point-check";
import type { SubscriptionCheck } from "@sharadox/web-push-web-library/subscription-check/type";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function readKey(value: unknown): Uint8Array | null {
  if (typeof value !== "string") return null;
  try {
    return decodeBase64Url(value.replace(/={1,2}$/, ""));
  } catch {
    return null;
  }
}

function isHttpsAddress(value: unknown): value is string {
  return typeof value === "string" && URL.canParse(value) && new URL(value).protocol === "https:";
}

/**
 * Checks that a value (what a browser posted, or a stored row) has the shape of a push subscription before it is
 * stored or used: an https endpoint, a 65-byte uncompressed `p256dh` and a 16-byte `auth`, both base64url. Gives the
 * subscription with only those fields (keys without padding), or the reason it was refused.
 *
 * @example
 * import { checkSubscription } from "@sharadox/web-push-web-library/subscription-check";
 * const check = checkSubscription(await request.json());
 * if (!check.valid) return Response.json({ error: check.reason }, { status: 400 });
 * await saveSubscription(check.subscription);
 */
export function checkSubscription(value: unknown): SubscriptionCheck {
  if (!isRecord(value)) return { valid: false, reason: "the subscription is not an object" };
  if (!isHttpsAddress(value.endpoint)) return { valid: false, reason: "the endpoint is not an https address" };
  const expirationTime = value.expirationTime ?? null;
  if (expirationTime !== null && typeof expirationTime !== "number")
    return { valid: false, reason: "the expirationTime is not a number or null" };
  if (!isRecord(value.keys)) return { valid: false, reason: "the keys are not an object" };
  const p256dh = readKey(value.keys.p256dh);
  if (!p256dh) return { valid: false, reason: "p256dh is not base64url" };
  if (!isUncompressedPoint(p256dh)) return { valid: false, reason: "p256dh is not a 65-byte uncompressed P-256 point" };
  const auth = readKey(value.keys.auth);
  if (!auth) return { valid: false, reason: "auth is not base64url" };
  if (auth.length !== 16) return { valid: false, reason: "auth is not 16 bytes" };
  return {
    valid: true,
    subscription: {
      endpoint: value.endpoint,
      expirationTime,
      keys: { p256dh: encodeBase64Url(p256dh), auth: encodeBase64Url(auth) },
    },
  };
}
