import { expect, test, vi } from "vitest";
import { requestNotificationPermission } from "@sharadox/web-push-web-library/permission-request";

test("asks the browser and gives its answer", async () => {
  const requestPermission = vi.fn(async () => "granted" as const);
  const scope = {
    Notification: { permission: "default" as const, requestPermission },
    PushManager: class {},
    navigator: { serviceWorker: {} },
  };
  await expect(requestNotificationPermission(scope)).resolves.toBe("granted");
  expect(requestPermission).toHaveBeenCalledOnce();
});

test("does not ask where push does not work", async () => {
  await expect(requestNotificationPermission({})).resolves.toBe("unsupported");
  await expect(requestNotificationPermission()).resolves.toBe("unsupported");
});
