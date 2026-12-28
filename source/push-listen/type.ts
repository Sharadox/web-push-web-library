/** An open window of the application, as a service worker's `clients.matchAll` gives it. */
export interface PushWindowClient {
  url: string;
  focus(): Promise<unknown>;
}

/** The part of a push event the listener reads. */
export interface PushListenEvent {
  data: { text(): string } | null;
  waitUntil(promise: Promise<unknown>): void;
}

/** The part of a notification click event the listener reads. */
export interface NotificationClickListenEvent {
  notification: { data: unknown; close(): void };
  waitUntil(promise: Promise<unknown>): void;
}

/**
 * The part of a service worker's global scope (`self`) the listener uses, written out so the library needs no
 * WebWorker types: pass `self` as it is.
 */
export interface PushListenScope {
  addEventListener(type: "push", listener: (event: PushListenEvent) => void): void;
  addEventListener(type: "notificationclick", listener: (event: NotificationClickListenEvent) => void): void;
  registration: { scope: string; showNotification(title: string, options?: NotificationOptions): Promise<void> };
  clients: {
    matchAll(options: { type: "window"; includeUncontrolled: boolean }): Promise<readonly PushWindowClient[]>;
    openWindow(url: string): Promise<unknown>;
  };
}

export interface PushListenOptions {
  /** The title shown when a push has no readable payload (a push must always show something). Defaults to "New Notification". */
  fallbackTitle?: string;
  /** The notification's icon address. */
  icon?: string;
  /** The small monochrome badge address (Android's status bar). */
  badge?: string;
  /**
   * Words the notification on the device from the payload's JSON object (its time in the device's own zone and
   * language, for example), so the server never has to: its title and body are shown, with the payload's `url` and
   * `tag`. Answering null, or throwing, shows the payload's own `title` and `body` instead; an empty title, the
   * fallback title.
   */
  format?: (data: Record<string, unknown>) => PushNotificationText | null;
}

/** What `format` gives: the notification's title and text. */
export interface PushNotificationText {
  title: string;
  body?: string;
}
