import { expect, test, vi } from "vitest";
import { unsubscribePush } from "@sharadox/web-push-web-library/push-unsubscribe";

const registrationWith = (subscription: unknown) =>
  ({ pushManager: { getSubscription: async () => subscription } }) as unknown as ServiceWorkerRegistration;

test("unsubscribes and gives the endpoint, for the server to delete", async () => {
  const unsubscribe = vi.fn(async () => true);
  await expect(
    unsubscribePush(registrationWith({ endpoint: "https://push.example.net/push/1", unsubscribe })),
  ).resolves.toBe("https://push.example.net/push/1");
  expect(unsubscribe).toHaveBeenCalledOnce();
});

test("gives null when there was no subscription", async () => {
  await expect(unsubscribePush(registrationWith(null))).resolves.toBeNull();
});
