# @sharadox/web-push-web-library

Web Push for any application, generic and unbranded: VAPID keys and signatures (RFC 8292), `aes128gcm` payload
encryption (RFC 8291 on RFC 8188), sending one notification with a typed result, a subscription shape check, browser
helpers to ask permission and subscribe, and a service-worker helper that shows notifications and opens them.

All the cryptography is WebCrypto (ECDH P-256, HKDF-SHA-256, AES-128-GCM, ECDSA P-256 with SHA-256), never home-made
and never the `web-push` package. The encryption is tested byte for byte against RFC 8291's own example (Section 5 and
Appendix A), and VAPID tokens are tested by verifying their signatures.

It runs wherever WebCrypto and `fetch` do: Node (the current LTS), Vercel functions, browsers and service workers.

## Install

```sh
pnpm add @sharadox/web-push-web-library @sharadox/end-to-end-encryption-web-library
```

Its one runtime need, `@sharadox/end-to-end-encryption-web-library` (for base64url), is a **peer dependency**
(`^0.5.0-development.28`: 0.5's development build and every 0.5 release): the library uses the application's own copy, so the application never
holds two (and needs no override to keep one). It runs wherever
WebCrypto does: Node.js, browsers and service workers.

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

## API

Every module is its own import path, `@sharadox/web-push-web-library/<module>`, and its types are at
`@sharadox/web-push-web-library/<module>/type`.

### Server

| Module               | Export                                                                                                | What it does                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vapid-key-create`   | `createVapidKeys()`, type `VapidKeys`                                                                 | A new P-256 key pair as base64url `{ publicKey, privateKey }` (65-byte uncompressed point, 32-byte scalar; the same text form as the `web-push` package, so existing keys keep working)                                                                                                                                                                                                                         |
| `vapid-key-export`   | `exportVapidKeys(pair)`                                                                               | An extractable WebCrypto `CryptoKeyPair` as `VapidKeys`                                                                                                                                                                                                                                                                                                                                                         |
| `vapid-key-import`   | `importVapidKeys(keys)`, type `VapidKeyPair`                                                          | `VapidKeys` into an unextractable signing key plus the public key's text; checks sizes and that both halves are one pair                                                                                                                                                                                                                                                                                        |
| `vapid-token-create` | `createVapidToken(options)`, type `VapidClaims`                                                       | An ES256 JWT `{ aud, exp, sub }` for a push service's origin: `audience` (an endpoint or origin, https), `subject` (`mailto:` or `https:`), `keys`, `lifetime` (seconds, 1 to 86400, default 12 hours), `now`                                                                                                                                                                                                   |
| `vapid-token-verify` | `verifyVapidToken({ token, publicKey, now })`                                                         | Checks the signature, the claims' shape and expiry; gives the claims or throws                                                                                                                                                                                                                                                                                                                                  |
| `payload-encrypt`    | `encryptPayload(options)`, `MAXIMUM_PAYLOAD_SIZE` (3993)                                              | The whole `aes128gcm` request body for a subscription's `keys` (`p256dh`, `auth`): text (UTF-8) or bytes, one 4096-byte record, a new salt and ECDH key each time (`salt` and `ephemeralKeys` only for test vectors)                                                                                                                                                                                            |
| `payload-decrypt`    | `decryptPayload({ body, keys })`                                                                      | Opens a message as the user agent would, with its key pair and authentication secret: for tests and test push services                                                                                                                                                                                                                                                                                          |
| `subscription-check` | `checkSubscription(value)`, types `WebPushSubscription`, `SubscriptionCheck`                          | `{ valid: true, subscription }` (only `endpoint`, `expirationTime`, `keys`; keys without padding) or `{ valid: false, reason }`: an https endpoint, a 65-byte uncompressed `p256dh`, a 16-byte `auth`                                                                                                                                                                                                           |
| `notification-send`  | `sendNotification(options)`, types `NotificationSendOptions`, `NotificationSendResult`, `PushUrgency` | Encrypts, signs and posts one message. Options: `subscription`, `payload` (a `PushNotificationPayload`, sent as JSON, or text or bytes; none for an empty push), `vapidKeys` (text or imported), `subject`, `timeToLive` (the `TTL` header, seconds, default 86400), `urgency` (`very-low`, `low`, `normal` by default, `high`), `topic` (1 to 32 base64url characters), `fetch` (injectable, for tests), `now` |

`sendNotification` never throws for what the network or the push service does. Its result's `kind` is:

| `kind`         | When                                 | Fields                                          | What the caller does     |
| -------------- | ------------------------------------ | ----------------------------------------------- | ------------------------ |
| `sent`         | 2xx                                  | `httpStatus`                                    | nothing                  |
| `gone`         | 404 or 410                           | `httpStatus`                                    | deletes the subscription |
| `rate-limited` | 429                                  | `httpStatus`, `retryAfter` (seconds, or `null`) | tries again later        |
| `failed`       | any other status                     | `httpStatus`, `body` (the answer's text)        | logs it                  |
| `unreachable`  | `fetch` threw                        | `error`                                         | tries again later        |
| `invalid`      | the subscription has the wrong shape | `reason`                                        | deletes the subscription |

It throws only for wrong options: a time to live that is not a whole number of seconds from 0, an unknown urgency, a
bad topic, a payload over 3993 bytes, or VAPID keys that are not one pair.

### Browser

| Module               | Export                                                      | What it does                                                                                                                                               |
| -------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `permission-read`    | `readNotificationPermission(scope?)`, type `PushPermission` | `granted`, `denied`, `default` or `unsupported` (no notifications, push manager or service worker), without asking                                         |
| `permission-request` | `requestNotificationPermission(scope?)`                     | Asks (call it from a click) and gives the answer; `unsupported` without asking                                                                             |
| `push-subscribe`     | `subscribePush({ registration, vapidPublicKey })`           | Subscribes (`userVisibleOnly`), keeping a subscription made with the same key and replacing one made with another; gives the checked `WebPushSubscription` |
| `push-unsubscribe`   | `unsubscribePush(registration)`                             | Unsubscribes; gives the old endpoint for the server to delete, or `null`                                                                                   |

`scope` defaults to `globalThis`; tests pass their own.

### Service worker

| Module                      | Export                                                                                                                             | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `push-listen`               | `listenToPush(self, { fallbackTitle, icon, badge, format })`, types `PushListenScope`, `PushListenOptions`, `PushNotificationText` | Shows each push's `{ title, body, url, tag }`, or what `format(data)` words from the payload's JSON object on the device (`{ title, body }`, with the payload's `url` and `tag`; null or a throw falls back to the payload's own words), so a server can send a bare time for the device to show in its own zone and language (the fallback title, default "New Notification", when there is none: a push must always show something); a click closes it, then focuses a window already on `url` or opens it. Only the application's own addresses open (relative ones resolve against its scope); anything else opens the scope |
| `notification-payload-read` | `readNotificationPayload(text)`, type `PushNotificationPayload`                                                                    | Reads the payload JSON; `null` when it is not JSON, has no title, or a field is not text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

### Building blocks

`content-key-derive` (`deriveContentKey`, RFC 8291's key and nonce through HKDF), `p-256-private-key-import`
(`importP256PrivateKey`, a raw P-256 private key through a JSON Web Key), `point-check` (`isUncompressedPoint`) and
`byte-decode` (`decodeBytes`, base64url to bytes typed for WebCrypto) are exported for anything building on the same
pieces.

## Privacy

Push messages are end-to-end encrypted between the application server and the browser: the push service (Google,
Mozilla, Apple) carries them without being able to read them. Keep what goes in a payload to what the notification shows.

## Development

`pnpm test:unit` (Vitest, 100% coverage), `pnpm test:benchmark`, `pnpm lint`, `pnpm type-check`, `pnpm build`, or
`pnpm verify` for all of them. The RFC 8291 test vectors are in `source/test-fixture/rfc-8291-vector`, copied verbatim
from the RFC.

## License

Licença de Código Aberto Sharadox (Sharadox Open Source License), version 0.3.0. See [LICENSE.md](LICENSE.md): the
[Portuguese text](source/license/portuguese.md) is the binding one, the [English translation](source/license/english.md)
is for convenience.
