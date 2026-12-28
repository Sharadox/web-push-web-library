/** Whether this browser may show push notifications: the browser's answer, or `unsupported` where push cannot work. */
export type PushPermission = NotificationPermission | "unsupported";

/** The globals push needs (`globalThis` in a browser), for tests to pass their own. */
export interface PushPermissionScope {
  Notification?: { permission: NotificationPermission; requestPermission?: () => Promise<NotificationPermission> };
  PushManager?: unknown;
  navigator?: { serviceWorker?: unknown };
}
