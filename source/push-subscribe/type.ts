export interface PushSubscribeOptions {
  /** The service worker's registration (`await navigator.serviceWorker.ready`). */
  registration: ServiceWorkerRegistration;
  /** The application's VAPID public key, base64url. */
  vapidPublicKey: string;
}
