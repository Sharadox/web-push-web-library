import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { checkSubscription } from "@sharadox/web-push-web-library/subscription-check";
import type { WebPushSubscription } from "@sharadox/web-push-web-library/subscription-check/type";
import type { PushSubscribeOptions } from "@sharadox/web-push-web-library/push-subscribe/type";

function sameBytes(buffer: ArrayBuffer | null, bytes: Uint8Array): boolean {
  if (!buffer || buffer.byteLength !== bytes.length) return false;
  const other = new Uint8Array(buffer);
  return bytes.every((byte, index) => byte === other[index]);
}

/**
 * Subscribes this browser to push through a service worker's registration with the application's VAPID public key
 * (visible notifications only, as browsers require), and gives the subscription to send to the server. A
 * subscription already made with the same key is kept; one made with another key is replaced. Ask for permission
 * first (`requestNotificationPermission`).
 *
 * @example
 * import { subscribePush } from "@sharadox/web-push-web-library/push-subscribe";
 * const registration = await navigator.serviceWorker.ready;
 * const subscription = await subscribePush({ registration, vapidPublicKey });
 * await fetch("/api/push-subscription/add", { method: "POST", body: JSON.stringify(subscription) });
 */
export async function subscribePush({
  registration,
  vapidPublicKey,
}: PushSubscribeOptions): Promise<WebPushSubscription> {
  const applicationServerKey = decodeBytes(vapidPublicKey);
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !sameBytes(subscription.options.applicationServerKey, applicationServerKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: applicationServerKey as Uint8Array<ArrayBuffer>,
  });
  const check = checkSubscription(subscription.toJSON());
  if (!check.valid) throw new Error(`the browser gave a subscription of the wrong shape: ${check.reason}`);
  return check.subscription;
}
