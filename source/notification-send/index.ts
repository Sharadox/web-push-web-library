import { encryptPayload } from "@sharadox/web-push-web-library/payload-encrypt";
import { checkSubscription } from "@sharadox/web-push-web-library/subscription-check";
import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";
import { createVapidToken } from "@sharadox/web-push-web-library/vapid-token-create";
import type { VapidKeys } from "@sharadox/web-push-web-library/vapid-key-create/type";
import type { VapidKeyPair } from "@sharadox/web-push-web-library/vapid-key-import/type";
import type {
  NotificationSendOptions,
  NotificationSendResult,
} from "@sharadox/web-push-web-library/notification-send/type";

const URGENCIES = ["very-low", "low", "normal", "high"];

const isVapidText = (keys: VapidKeys | VapidKeyPair): keys is VapidKeys => typeof keys.privateKey === "string";

function readRetryAfter(value: string | null, now: Date): number | null {
  if (value === null) return null;
  if (/^\d+$/.test(value)) return Number(value);
  const date = Date.parse(value);
  if (Number.isNaN(date)) return null;
  return Math.max(0, Math.ceil((date - now.getTime()) / 1000));
}

function encodePayload(payload: NonNullable<NotificationSendOptions["payload"]>): string | Uint8Array {
  return typeof payload === "string" || payload instanceof Uint8Array ? payload : JSON.stringify(payload);
}

/**
 * Sends one push message to one subscription (RFC 8030), encrypted with `aes128gcm` (RFC 8291) and signed with VAPID
 * (RFC 8292), and says what happened. Never throws for what the push service or the network does, only for options
 * that are wrong (a TTL, an urgency, a topic, a payload over 3993 bytes, VAPID keys that are not one pair).
 *
 * @example
 * import { sendNotification } from "@sharadox/web-push-web-library/notification-send";
 * const result = await sendNotification({
 *   subscription: row.subscription,
 *   payload: { title: "Dentist", body: "In 10 minutes", url: "/en/event/1", tag: "event-1" },
 *   vapidKeys,
 *   subject: "mailto:contact@example.com",
 *   timeToLive: 600,
 *   urgency: "high",
 * });
 * if (result.kind === "gone") await deleteSubscription(row.id);
 */
export async function sendNotification({
  subscription,
  payload,
  vapidKeys,
  subject,
  timeToLive = 24 * 60 * 60,
  urgency = "normal",
  topic,
  fetch = globalThis.fetch,
  now = new Date(),
}: NotificationSendOptions): Promise<NotificationSendResult> {
  if (!Number.isInteger(timeToLive) || timeToLive < 0)
    throw new Error("the time to live must be a whole number of seconds, 0 or more");
  if (!URGENCIES.includes(urgency)) throw new Error("the urgency must be very-low, low, normal or high");
  if (topic !== undefined && !/^[A-Za-z0-9_-]{1,32}$/.test(topic))
    throw new Error("the topic must be 1 to 32 base64url characters");
  const check = checkSubscription(subscription);
  if (!check.valid) return { kind: "invalid", reason: check.reason };
  const { endpoint, keys } = check.subscription;

  const signingKeys = isVapidText(vapidKeys) ? await importVapidKeys(vapidKeys) : vapidKeys;
  const token = await createVapidToken({ audience: endpoint, subject, keys: signingKeys, now });
  const headers = new Headers({
    Authorization: `vapid t=${token}, k=${signingKeys.publicKey}`,
    TTL: String(timeToLive),
    Urgency: urgency,
  });
  if (topic !== undefined) headers.set("Topic", topic);
  let body: Uint8Array<ArrayBuffer> | undefined;
  if (payload !== undefined) {
    body = await encryptPayload({ payload: encodePayload(payload), keys });
    headers.set("Content-Encoding", "aes128gcm");
    headers.set("Content-Type", "application/octet-stream");
  }

  let response: Response;
  try {
    response = await fetch(endpoint, { method: "POST", headers, ...(body ? { body } : {}) });
  } catch (error) {
    return { kind: "unreachable", error: error instanceof Error ? error.message : String(error) };
  }
  const httpStatus = response.status;
  if (httpStatus >= 200 && httpStatus < 300) return { kind: "sent", httpStatus };
  if (httpStatus === 404 || httpStatus === 410) return { kind: "gone", httpStatus };
  if (httpStatus === 429)
    return { kind: "rate-limited", httpStatus, retryAfter: readRetryAfter(response.headers.get("Retry-After"), now) };
  return { kind: "failed", httpStatus, body: await response.text() };
}
