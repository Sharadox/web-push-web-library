/**
 * The JSON a server sends for `listenToPush` to show: the notification's title and text, the address a click opens,
 * and a tag (a newer notification with the same tag replaces the older one).
 */
export interface PushNotificationPayload {
  title: string;
  body?: string;
  /** An address of the application (absolute, or relative to its scope) that a click opens or focuses. */
  url?: string;
  tag?: string;
}
