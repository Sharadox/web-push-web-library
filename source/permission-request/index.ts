import { readNotificationPermission } from "@sharadox/web-push-web-library/permission-read";
import type { PushPermission, PushPermissionScope } from "@sharadox/web-push-web-library/permission-read/type";

/**
 * Asks the person to allow notifications, and gives their answer (`unsupported` without asking where push cannot
 * work). Browsers only ask from a click, so call it from one.
 *
 * @example
 * import { requestNotificationPermission } from "@sharadox/web-push-web-library/permission-request";
 * button.onclick = async () => {
 *   if ((await requestNotificationPermission()) === "granted") await subscribe();
 * };
 */
export async function requestNotificationPermission(
  scope: PushPermissionScope = globalThis as unknown as PushPermissionScope,
): Promise<PushPermission> {
  if (readNotificationPermission(scope) === "unsupported") return "unsupported";
  return scope.Notification!.requestPermission!();
}
