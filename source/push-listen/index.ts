import { readNotificationPayload } from "@sharadox/web-push-web-library/notification-payload-read";
import type { PushListenOptions, PushListenScope } from "@sharadox/web-push-web-library/push-listen/type";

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
 * `url` or opens one. Addresses of other sites are never opened. Call it once at the top of the service worker.
 *
 * @example
 * // service-worker.ts
 * import { listenToPush } from "@sharadox/web-push-web-library/push-listen";
 * declare const self: ServiceWorkerGlobalScope;
 * listenToPush(self, { fallbackTitle: "New Reminder", icon: "/icon-192.png" });
 */
export function listenToPush(scope: PushListenScope, options: PushListenOptions = {}): void {
  const { fallbackTitle = "New Notification", icon, badge } = options;
  scope.addEventListener("push", (event) => {
    const payload = readNotificationPayload(event.data ? event.data.text() : null);
    const notification: NotificationOptions = {
      ...(payload?.body !== undefined ? { body: payload.body } : {}),
      ...(payload?.tag !== undefined ? { tag: payload.tag } : {}),
      ...(icon !== undefined ? { icon } : {}),
      ...(badge !== undefined ? { badge } : {}),
      data: payload?.url !== undefined ? { url: payload.url } : {},
    };
    event.waitUntil(scope.registration.showNotification(payload?.title ?? fallbackTitle, notification));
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
