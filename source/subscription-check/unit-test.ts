import { expect, test } from "vitest";
import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { checkSubscription } from "@sharadox/web-push-web-library/subscription-check";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

const VALID = {
  endpoint: "https://push.example.net/push/JzLQ3raZJfFBR0aqvOMsLrt54w4rJUsV",
  expirationTime: null,
  keys: { p256dh: RFC_8291_VECTOR.userAgentPublicKey, auth: RFC_8291_VECTOR.authenticationSecret },
};

test("accepts a browser's PushSubscription JSON, keeping only what sending needs", () => {
  expect(checkSubscription({ ...VALID, extra: true })).toEqual({ valid: true, subscription: VALID });
  expect(checkSubscription({ ...VALID, expirationTime: 1_800_000_000_000 })).toEqual({
    valid: true,
    subscription: { ...VALID, expirationTime: 1_800_000_000_000 },
  });
  const withoutExpiry = { endpoint: VALID.endpoint, keys: VALID.keys };
  expect(checkSubscription(withoutExpiry)).toEqual({ valid: true, subscription: VALID });
});

test("accepts keys with base64 padding, giving them back without it", () => {
  const padded = { ...VALID, keys: { p256dh: VALID.keys.p256dh + "=", auth: VALID.keys.auth + "==" } };
  expect(checkSubscription(padded)).toEqual({ valid: true, subscription: VALID });
});

test.each([
  [null, "the subscription is not an object"],
  ["x", "the subscription is not an object"],
  [{ ...VALID, endpoint: 1 }, "the endpoint is not an https address"],
  [{ ...VALID, endpoint: "not an address" }, "the endpoint is not an https address"],
  [{ ...VALID, endpoint: "http://push.example.net/x" }, "the endpoint is not an https address"],
  [{ ...VALID, expirationTime: "tomorrow" }, "the expirationTime is not a number or null"],
  [{ ...VALID, keys: null }, "the keys are not an object"],
  [{ ...VALID, keys: { ...VALID.keys, p256dh: 5 } }, "p256dh is not base64url"],
  [{ ...VALID, keys: { ...VALID.keys, p256dh: "a+b/" } }, "p256dh is not base64url"],
  [
    { ...VALID, keys: { ...VALID.keys, p256dh: encodeBase64Url(new Uint8Array(65)) } },
    "p256dh is not a 65-byte uncompressed P-256 point",
  ],
  [
    { ...VALID, keys: { ...VALID.keys, p256dh: encodeBase64Url(new Uint8Array(33).fill(4)) } },
    "p256dh is not a 65-byte uncompressed P-256 point",
  ],
  [{ ...VALID, keys: { ...VALID.keys, auth: "%%" } }, "auth is not base64url"],
  [{ ...VALID, keys: { ...VALID.keys, auth: encodeBase64Url(new Uint8Array(12)) } }, "auth is not 16 bytes"],
])("refuses %j: %s", (value, reason) => {
  expect(checkSubscription(value)).toEqual({ valid: false, reason });
});
