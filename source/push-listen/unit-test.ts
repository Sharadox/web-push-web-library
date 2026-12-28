import { expect, test, vi } from "vitest";
import { listenToPush } from "@sharadox/web-push-web-library/push-listen";
import type { PushListenScope, PushWindowClient } from "@sharadox/web-push-web-library/push-listen/type";

function fakeScope(windows: PushWindowClient[] = []) {
  const listeners = new Map<string, (event: never) => void>();
  const showNotification = vi.fn<(title: string, options?: NotificationOptions) => Promise<void>>(
    async () => undefined,
  );
  const openWindow = vi.fn<(url: string) => Promise<null>>(async () => null);
  const matchAll = vi.fn<(options: { type: "window"; includeUncontrolled: boolean }) => Promise<PushWindowClient[]>>(
    async () => windows,
  );
  const scope: PushListenScope = {
    addEventListener: (type: string, listener: (event: never) => void) => void listeners.set(type, listener),
    registration: { scope: "https://calendar.example.com/", showNotification },
    clients: { matchAll, openWindow },
  } as PushListenScope;
  const dispatch = async (type: string, event: object) => {
    const promises: Promise<unknown>[] = [];
    listeners.get(type)!({ ...event, waitUntil: (promise: Promise<unknown>) => void promises.push(promise) } as never);
    await Promise.all(promises);
    expect(promises).toHaveLength(1);
  };
  return { scope, dispatch, showNotification, openWindow, matchAll };
}

const pushEvent = (text: string | null) => ({ data: text === null ? null : { text: () => text } });
const clickEvent = (data: unknown) => ({ notification: { data, close: vi.fn() } });

test("shows the notification of a JSON payload, keeping its address for the click", async () => {
  const { scope, dispatch, showNotification } = fakeScope();
  listenToPush(scope, { icon: "/icon.png", badge: "/badge.png" });
  await dispatch("push", pushEvent('{"title":"Dentist","body":"In 10 minutes","url":"/en/event/1","tag":"event-1"}'));
  expect(showNotification).toHaveBeenCalledWith("Dentist", {
    body: "In 10 minutes",
    tag: "event-1",
    icon: "/icon.png",
    badge: "/badge.png",
    data: { url: "/en/event/1" },
  });
});

test("shows the fallback title for an empty or unreadable payload (a push must always show something)", async () => {
  const { scope, dispatch, showNotification } = fakeScope();
  listenToPush(scope, { fallbackTitle: "Nova Notificação" });
  await dispatch("push", pushEvent(null));
  await dispatch("push", pushEvent("not json"));
  expect(showNotification).toHaveBeenNthCalledWith(1, "Nova Notificação", { data: {} });
  expect(showNotification).toHaveBeenNthCalledWith(2, "Nova Notificação", { data: {} });
  const plain = fakeScope();
  listenToPush(plain.scope);
  await plain.dispatch("push", pushEvent(null));
  expect(plain.showNotification).toHaveBeenCalledWith("New Notification", { data: {} });
});

test("a click focuses a window already on the address", async () => {
  const focus = vi.fn(async () => undefined);
  const windows = [
    { url: "https://calendar.example.com/en", focus: vi.fn() },
    { url: "https://calendar.example.com/en/event/1", focus },
  ];
  const { scope, dispatch, openWindow, matchAll } = fakeScope(windows);
  listenToPush(scope);
  const event = clickEvent({ url: "/en/event/1" });
  await dispatch("notificationclick", event);
  expect(event.notification.close).toHaveBeenCalledOnce();
  expect(matchAll).toHaveBeenCalledWith({ type: "window", includeUncontrolled: true });
  expect(focus).toHaveBeenCalledOnce();
  expect(openWindow).not.toHaveBeenCalled();
});

test("a click opens the address when no window is on it", async () => {
  const { scope, dispatch, openWindow } = fakeScope([{ url: "https://calendar.example.com/en", focus: vi.fn() }]);
  listenToPush(scope);
  await dispatch("notificationclick", clickEvent({ url: "https://calendar.example.com/en/event/2?day=1" }));
  expect(openWindow).toHaveBeenCalledWith("https://calendar.example.com/en/event/2?day=1");
});

test("a click opens the application's scope without an address, or for another site's address", async () => {
  for (const data of [{}, null, { url: "https://evil.example/phish" }, { url: 5 }]) {
    const { scope, dispatch, openWindow } = fakeScope();
    listenToPush(scope);
    await dispatch("notificationclick", clickEvent(data));
    expect(openWindow).toHaveBeenCalledWith("https://calendar.example.com/");
  }
});
