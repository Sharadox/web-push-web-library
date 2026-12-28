import { expect, test } from "vitest";
import { readNotificationPermission } from "@sharadox/web-push-web-library/permission-read";

const supported = (permission: NotificationPermission) => ({
  Notification: { permission },
  PushManager: class {},
  navigator: { serviceWorker: {} },
});

test.each(["granted", "denied", "default"] as const)("reads %s where push works", (permission) => {
  expect(readNotificationPermission(supported(permission))).toBe(permission);
});

test("says unsupported without notifications, push or service workers", () => {
  const { Notification, PushManager, navigator } = supported("granted");
  expect(readNotificationPermission({ PushManager, navigator })).toBe("unsupported");
  expect(readNotificationPermission({ Notification, navigator })).toBe("unsupported");
  expect(readNotificationPermission({ Notification, PushManager, navigator: {} })).toBe("unsupported");
  expect(readNotificationPermission({ Notification, PushManager })).toBe("unsupported");
});

test("reads the global scope by default (Node has no notifications)", () => {
  expect(readNotificationPermission()).toBe("unsupported");
});
