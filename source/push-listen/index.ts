import { readNotificationPayload } from "@sharadox/web-push-web-library/notification-payload-read";
import type { PushNotificationPayload } from "@sharadox/web-push-web-library/notification-payload-read/type";
import type { PushListenOptions, PushListenScope } from "@sharadox/web-push-web-library/push-listen/type";

/** The payload's JSON object, or null when it isn't one. */
function readObject(text: string | null): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text ?? "");
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** The notification `format` words from the payload, with the payload's text `url` and `tag`; null when it gives none. */
function formatPayload(text: string | null, format: PushListenOptions["format"]): PushNotificationPayload | null {
  const data = format && readObject(text);
  if (!data) return null;
  let words;
  try {
    words = format(data);
  } catch {
    return null;
  }
  if (!words) return null;
  const payload: PushNotificationPayload = { title: words.title };
  if (words.body !== undefined) payload.body = words.body;
  for (const field of ["url", "tag"] as const) if (typeof data[field] === "string") payload[field] = data[field];
  return payload;
}

/** Only an address of the application itself may be opened; anything else opens the application's start. */
function targetAddress(data: unknown, scope: string): string {
  const url = typeof data === "object" && data !== null ? (data as { url?: unknown }).url : undefined;
  if (typeof url !== "string") return scope;
  const target = new URL(url, scope);
  return target.origin === new URL(scope).origin ? target.href : scope;
}

/**
 * Makes a service worker show push notifications: each push's JSON payload `{ title, body, url, tag }` becomes a
 * notification (the fallback title when it has none), and a click closes it, then focuses a window already on its
 * `url` or opens one. Addresses of other sites are never opened. `format` words it on the device instead, from any
 * JSON the server sent (a time in the device's own zone, say). Call it once at the top of the service worker.
 *
 * @example
 * // service-worker.ts
 * import { listenToPush } from "@sharadox/web-push-web-library/push-listen";
 * declare const self: ServiceWorkerGlobalScope;
 * listenToPush(self, { fallbackTitle: "New Reminder", icon: "/icon-192.png" });
 */
export function listenToPush(scope: PushListenScope, options: PushListenOptions = {}): void {
  const { fallbackTitle = "New Notification", icon, badge, format } = options;
  scope.addEventListener("push", (event) => {
    const text = event.data ? event.data.text() : null;
    const payload = formatPayload(text, format) ?? readNotificationPayload(text);
    const notification: NotificationOptions = {
      ...(payload?.body !== undefined ? { body: payload.body } : {}),
      ...(payload?.tag !== undefined ? { tag: payload.tag } : {}),
      ...(icon !== undefined ? { icon } : {}),
      ...(badge !== undefined ? { badge } : {}),
      data: payload?.url !== undefined ? { url: payload.url } : {},
    };
    event.waitUntil(scope.registration.showNotification(payload?.title || fallbackTitle, notification));
  });
  scope.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const url = targetAddress(event.notification.data, scope.registration.scope);
    event.waitUntil(
      (async () => {
        const windows = await scope.clients.matchAll({ type: "window", includeUncontrolled: true });
        const open = windows.find((client) => client.url === url);
        await (open ? open.focus() : scope.clients.openWindow(url));
      })(),
    );
  });
}
