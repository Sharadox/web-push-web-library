import type { PushPermission, PushPermissionScope } from "@sharadox/web-push-web-library/permission-read/type";

/**
 * Reads whether this browser may show push notifications, without asking: `granted`, `denied`, `default` (not asked
 * yet), or `unsupported` where notifications, push or service workers are missing (an iPhone's Safari outside a home
 * screen application, for example).
 *
 * @example
 * import { readNotificationPermission } from "@sharadox/web-push-web-library/permission-read";
 * if (readNotificationPermission() === "default") showEnableButton();
 */
export function readNotificationPermission(
  scope: PushPermissionScope = globalThis as unknown as PushPermissionScope,
): PushPermission {
  if (!scope.Notification || !scope.PushManager || !scope.navigator?.serviceWorker) return "unsupported";
  return scope.Notification.permission;
}
