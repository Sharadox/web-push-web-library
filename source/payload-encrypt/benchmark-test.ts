import { expect, test } from "vitest";
import { encryptPayload } from "@sharadox/web-push-web-library/payload-encrypt";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

const KEYS = { p256dh: RFC_8291_VECTOR.userAgentPublicKey, auth: RFC_8291_VECTOR.authenticationSecret };

test("encrypting a notification takes well under 20 milliseconds", async ({ bench }) => {
  const payload = JSON.stringify({ title: "Dentist", body: "In 10 minutes", url: "/en/event/1", tag: "event-1" });
  const result = await bench("encryptPayload", () => encryptPayload({ payload, keys: KEYS })).run();
  expect(result.latency.mean).toBeLessThan(20);
});
