import { expect, test } from "vitest";
import { decodeBytes } from "@sharadox/web-push-web-library/byte-decode";
import { createVapidToken } from "@sharadox/web-push-web-library/vapid-token-create";
import { verifyVapidToken } from "@sharadox/web-push-web-library/vapid-token-verify";
import { createVapidKeys } from "@sharadox/web-push-web-library/vapid-key-create";
import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";

const NOW = new Date("2026-12-28T00:00:00Z");
const NOW_SECONDS = NOW.getTime() / 1000;
const decodeJson = (part: string) => JSON.parse(new TextDecoder().decode(decodeBytes(part))) as unknown;

async function keyPair() {
  const keys = await createVapidKeys();
  return { keys, pair: await importVapidKeys(keys) };
}

test("signs an ES256 JWT for the push service's origin (RFC 8292) that verifies with the public key", async () => {
  const { keys, pair } = await keyPair();
  const token = await createVapidToken({
    audience: "https://push.example.net/push/JzLQ3raZJfFBR0aqvOMsLrt54w4rJUsV?x=1",
    subject: "mailto:push@example.com",
    keys: pair,
    now: NOW,
  });
  const [header, claims, signature] = token.split(".");
  expect(decodeJson(header!)).toEqual({ typ: "JWT", alg: "ES256" });
  expect(decodeJson(claims!)).toEqual({
    aud: "https://push.example.net",
    exp: NOW_SECONDS + 12 * 60 * 60,
    sub: "mailto:push@example.com",
  });
  expect(decodeBytes(signature!)).toHaveLength(64);
  await expect(verifyVapidToken({ token, publicKey: keys.publicKey, now: NOW })).resolves.toEqual({
    aud: "https://push.example.net",
    exp: NOW_SECONDS + 12 * 60 * 60,
    sub: "mailto:push@example.com",
  });
});

test("takes a chosen lifetime up to 24 hours, and an https subject", async () => {
  const { keys, pair } = await keyPair();
  const token = await createVapidToken({
    audience: "https://push.example.net",
    subject: "https://example.com/contact",
    keys: pair,
    lifetime: 24 * 60 * 60,
  });
  const claims = await verifyVapidToken({ token, publicKey: keys.publicKey });
  expect(claims.sub).toBe("https://example.com/contact");
  expect(claims.exp - Math.floor(Date.now() / 1000)).toBeGreaterThan(24 * 60 * 60 - 5);
});

test("refuses a lifetime over 24 hours or not a positive whole number of seconds", async () => {
  const { pair } = await keyPair();
  const options = { audience: "https://push.example.net", subject: "mailto:a@example.com", keys: pair };
  for (const lifetime of [24 * 60 * 60 + 1, 0, 1.5])
    await expect(createVapidToken({ ...options, lifetime })).rejects.toThrow(
      "the VAPID token's lifetime must be 1 to 86400 whole seconds",
    );
});

test("refuses a subject that is neither mailto: nor https:", async () => {
  const { pair } = await keyPair();
  await expect(
    createVapidToken({ audience: "https://push.example.net", subject: "push@example.com", keys: pair }),
  ).rejects.toThrow("the VAPID subject must be a mailto: or https: address");
});

test("refuses an audience that is not https", async () => {
  const { pair } = await keyPair();
  await expect(
    createVapidToken({ audience: "http://push.example.net", subject: "mailto:a@example.com", keys: pair }),
  ).rejects.toThrow("the VAPID audience must be an https address");
});
