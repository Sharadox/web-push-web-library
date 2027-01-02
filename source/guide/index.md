Web Push for any application, generic and unbranded: VAPID keys and signatures (RFC 8292), `aes128gcm` payload
encryption (RFC 8291 on RFC 8188), sending one notification with a typed result, a subscription shape check, browser
helpers to ask permission and subscribe, and a service-worker helper that shows notifications and opens them.

All the cryptography is WebCrypto (ECDH P-256, HKDF-SHA-256, AES-128-GCM, ECDSA P-256 with SHA-256), never home-made
and never the `web-push` package. The encryption is tested byte for byte against RFC 8291's own example (Section 5 and
Appendix A), and VAPID tokens are tested by verifying their signatures.

It runs wherever WebCrypto and `fetch` do: Node (the current LTS), Vercel functions, browsers and service workers.

## How it fits together

1. **Once per application and environment**, create VAPID keys and store them as secrets (the private key is a secret;
   the public key is not):

   ```ts
   import { createVapidKeys } from "@sharadox/web-push-web-library/vapid-key-create";
   const { publicKey, privateKey } = await createVapidKeys();
   ```

2. **The service worker** shows what arrives:

   ```ts
   // service-worker.ts
   import { listenToPush } from "@sharadox/web-push-web-library/push-listen";
   declare const self: ServiceWorkerGlobalScope;
   listenToPush(self, { fallbackTitle: "New Reminder", icon: "/icon-192.png", badge: "/badge.png" });
   ```

3. **The page** asks, from a click, and subscribes; the server stores the subscription:

   ```ts
   import { requestNotificationPermission } from "@sharadox/web-push-web-library/permission-request";
   import { subscribePush } from "@sharadox/web-push-web-library/push-subscribe";

   if ((await requestNotificationPermission()) === "granted") {
     const registration = await navigator.serviceWorker.ready;
     const subscription = await subscribePush({ registration, vapidPublicKey });
     await fetch("/api/push-subscription/add", { method: "POST", body: JSON.stringify(subscription) });
   }
   ```

   ```ts
   // the route that receives it
   import { checkSubscription } from "@sharadox/web-push-web-library/subscription-check";
   const check = checkSubscription(await request.json());
   if (!check.valid) return Response.json({ error: check.reason }, { status: 400 });
   ```

4. **The server** sends, and deletes subscriptions that are gone:

   ```ts
   import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";
   import { sendNotification } from "@sharadox/web-push-web-library/notification-send";

   const vapidKeys = await importVapidKeys({ publicKey, privateKey }); // once, at start
   const result = await sendNotification({
     subscription,
     payload: { title: "Dentist", body: "In 10 minutes", url: "/en/event/1", tag: "event-1" },
     vapidKeys,
     subject: "mailto:contact@example.com",
     timeToLive: 600,
     urgency: "high",
     topic: "event-1",
   });
   if (result.kind === "gone") await deleteSubscription(subscription.endpoint);
   if (result.kind === "rate-limited") await retryLater(result.retryAfter ?? 60);
   ```

## Privacy

Push messages are end-to-end encrypted between the application server and the browser: the push service (Google,
Mozilla, Apple) carries them without being able to read them. Keep what goes in a payload to what the notification shows.
