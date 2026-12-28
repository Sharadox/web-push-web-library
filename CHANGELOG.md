# Changelog

What changed in each version of `@sharadox/web-push-web-library`, newest first.

## 0.1.3

The end-to-end-encryption-web-library peer is ^0.5.0-development.28 (the tests install 0.5.0-development.28 exactly): it takes the 0.5 development build applications pin, which >=0.3.0 doesn't match as a prerelease, and every 0.5 release, so an application holds one copy.

## 0.1.2

@sharadox/end-to-end-encryption-web-library (base64url) is now a peer dependency (>=0.3.0), kept in devDependencies for the tests: the application's own copy is used, so an application on a newer version holds one copy without an override. Applications install it themselves. listenToPush takes format(data) → { title, body? } | null: the notification worded on the device from the payload's JSON (a bare time shown in the device's own zone and language), with the payload's url and tag; null or a throw keeps the payload's own words.

## 0.1.1

README: what the library needs at runtime.

## 0.1.0

The first version. Server: VAPID keys (create, export, import as base64url) and ES256 tokens (create, verify, RFC
8292); `aes128gcm` payload encryption and decryption (RFC 8291 on RFC 8188), tested against RFC 8291's example byte for
byte; `checkSubscription`; `sendNotification` with time to live, urgency and topic, an injectable `fetch` and a typed
result (`sent`, `gone`, `rate-limited` with Retry-After, `failed`, `unreachable`, `invalid`). Browser: permission read
and request, subscribe and unsubscribe. Service worker: `listenToPush`, showing `{ title, body, url, tag }` payloads and
opening or focusing their address on click. All on WebCrypto.
