import type { PushNotificationPayload } from "@sharadox/web-push-web-library/notification-payload-read/type";
import type { VapidKeys } from "@sharadox/web-push-web-library/vapid-key-create/type";
import type { VapidKeyPair } from "@sharadox/web-push-web-library/vapid-key-import/type";

/** How soon the push service should deliver (RFC 8030, Section 5.3): lower urgencies save the device's battery. */
export type PushUrgency = "very-low" | "low" | "normal" | "high";

export interface NotificationSendOptions {
  /** The subscription as stored (checked again here): `PushSubscription.toJSON()`. */
  subscription: unknown;
  /** A notification for `listenToPush` (sent as JSON), any text, or bytes. Leave it out to send a push with no data. */
  payload?: PushNotificationPayload | string | Uint8Array;
  /** The application's VAPID keys: as text (imported for each send) or already imported (`importVapidKeys`). */
  vapidKeys: VapidKeys | VapidKeyPair;
  /** Who the push service can reach about this sender: a `mailto:` or `https:` address. */
  subject: string;
  /** Seconds the push service keeps the message for a device that is offline (the `TTL` header). Defaults to a day. */
  timeToLive?: number;
  /** Defaults to `normal`. */
  urgency?: PushUrgency;
  /** A name (1 to 32 base64url characters) under which a newer message replaces one still waiting (the `Topic` header). */
  topic?: string;
  /** The `fetch` to send with, for tests. Defaults to the global one. */
  fetch?: typeof fetch;
  /** The time the VAPID token is signed at. Defaults to now. */
  now?: Date;
}

/**
 * What happened to one send. `gone`: the subscription no longer exists (404 or 410), so delete it. `rate-limited`:
 * try again after `retryAfter` seconds (null when the push service gave no usable time). `failed`: any other answer,
 * with its text. `unreachable`: no answer at all. `invalid`: the stored subscription has the wrong shape, nothing
 * was sent.
 */
export type NotificationSendResult =
  | { kind: "sent"; httpStatus: number }
  | { kind: "gone"; httpStatus: 404 | 410 }
  | { kind: "rate-limited"; httpStatus: 429; retryAfter: number | null }
  | { kind: "failed"; httpStatus: number; body: string }
  | { kind: "unreachable"; error: string }
  | { kind: "invalid"; reason: string };
