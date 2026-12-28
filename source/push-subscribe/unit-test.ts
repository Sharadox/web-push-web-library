import { expect, test, vi } from "vitest";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { subscribePush } from "@sharadox/web-push-web-library/push-subscribe";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

const VAPID_PUBLIC_KEY = RFC_8291_VECTOR.applicationServerPublicKey;
const JSON_SUBSCRIPTION = {
  endpoint: "https://push.example.net/push/1",
  expirationTime: null,
  keys: { p256dh: RFC_8291_VECTOR.userAgentPublicKey, auth: RFC_8291_VECTOR.authenticationSecret },
};

function fakeSubscription(key: Uint8Array | null, json: unknown = JSON_SUBSCRIPTION) {
  return {
    options: { applicationServerKey: key ? key.buffer : null, userVisibleOnly: true },
    toJSON: () => json,
    unsubscribe: vi.fn(async () => true),
  };
}

function fakeRegistration(existing: ReturnType<typeof fakeSubscription> | null, created = fakeSubscription(null)) {
  const pushManager = {
    getSubscription: vi.fn(async () => existing),
    subscribe: vi.fn<(options: PushSubscriptionOptionsInit) => Promise<typeof created>>(async () => created),
  };
  return { registration: { pushManager } as unknown as ServiceWorkerRegistration, pushManager };
}

test("subscribes with the VAPID public key, visible notifications only, and gives the subscription's JSON", async () => {
  const { registration, pushManager } = fakeRegistration(null);
  await expect(subscribePush({ registration, vapidPublicKey: VAPID_PUBLIC_KEY })).resolves.toEqual(JSON_SUBSCRIPTION);
  const [options] = pushManager.subscribe.mock.calls[0]!;
  expect(options.userVisibleOnly).toBe(true);
  expect(new Uint8Array(options.applicationServerKey as Uint8Array)).toEqual(decodeBytes(VAPID_PUBLIC_KEY));
});

test("keeps a subscription made with the same key", async () => {
  const existing = fakeSubscription(decodeBytes(VAPID_PUBLIC_KEY));
  const { registration, pushManager } = fakeRegistration(existing);
  await expect(subscribePush({ registration, vapidPublicKey: VAPID_PUBLIC_KEY })).resolves.toEqual(JSON_SUBSCRIPTION);
  expect(pushManager.subscribe).not.toHaveBeenCalled();
  expect(existing.unsubscribe).not.toHaveBeenCalled();
});

test("replaces a subscription made with another key or none", async () => {
  for (const key of [decodeBytes(RFC_8291_VECTOR.userAgentPublicKey), null]) {
    const existing = fakeSubscription(key);
    const { registration, pushManager } = fakeRegistration(existing);
    await subscribePush({ registration, vapidPublicKey: VAPID_PUBLIC_KEY });
    expect(existing.unsubscribe).toHaveBeenCalledOnce();
    expect(pushManager.subscribe).toHaveBeenCalledOnce();
  }
});

test("refuses a subscription of the wrong shape from the browser", async () => {
  const { registration } = fakeRegistration(null, fakeSubscription(null, { endpoint: "x" }));
  await expect(subscribePush({ registration, vapidPublicKey: VAPID_PUBLIC_KEY })).rejects.toThrow(
    "the browser gave a subscription of the wrong shape: the endpoint is not an https address",
  );
});
