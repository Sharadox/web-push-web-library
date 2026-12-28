/**
 * Unsubscribes this browser from push, and gives the endpoint it had (for the server to delete), or null when there
 * was no subscription.
 *
 * @example
 * import { unsubscribePush } from "@sharadox/web-push-web-library/push-unsubscribe";
 * const endpoint = await unsubscribePush(await navigator.serviceWorker.ready);
 * if (endpoint) await fetch("/api/push-subscription/delete", { method: "POST", body: JSON.stringify({ endpoint }) });
 */
export async function unsubscribePush(registration: ServiceWorkerRegistration): Promise<string | null> {
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return null;
  await subscription.unsubscribe();
  return subscription.endpoint;
}
