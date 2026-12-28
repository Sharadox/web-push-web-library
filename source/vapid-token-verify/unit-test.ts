import { expect, test } from "vitest";
import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { createVapidToken } from "@sharadox/web-push-web-library/vapid-token-create";
import { verifyVapidToken } from "@sharadox/web-push-web-library/vapid-token-verify";
import { createVapidKeys } from "@sharadox/web-push-web-library/vapid-key-create";
import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";

const NOW = new Date("2026-12-28T00:00:00Z");
const encodeJson = (value: unknown) => encodeBase64Url(new TextEncoder().encode(JSON.stringify(value)));

async function signedToken() {
  const keys = await createVapidKeys();
  const pair = await importVapidKeys(keys);
  const token = await createVapidToken({
    audience: "https://push.example.net",
    subject: "mailto:a@example.com",
    keys: pair,
    now: NOW,
  });
  return { keys, pair, token };
}

test("refuses a token signed by another key", async () => {
  const { token } = await signedToken();
  const other = await createVapidKeys();
  await expect(verifyVapidToken({ token, publicKey: other.publicKey, now: NOW })).rejects.toThrow(
    "the VAPID token's signature is wrong",
  );
});

test("refuses changed claims", async () => {
  const { keys, token } = await signedToken();
  const [header, , signature] = token.split(".");
  const changed = `${header}.${encodeJson({ aud: "https://evil.example", exp: 1, sub: "mailto:a@example.com" })}.${signature}`;
  await expect(verifyVapidToken({ token: changed, publicKey: keys.publicKey, now: NOW })).rejects.toThrow(
    "the VAPID token's signature is wrong",
  );
});

test("refuses an expired token", async () => {
  const { keys, token } = await signedToken();
  const later = new Date(NOW.getTime() + 13 * 60 * 60 * 1000);
  await expect(verifyVapidToken({ token, publicKey: keys.publicKey, now: later })).rejects.toThrow(
    "the VAPID token has expired",
  );
});

test("refuses a token that is not three parts, or not ES256", async () => {
  const { keys, token } = await signedToken();
  await expect(verifyVapidToken({ token: "a.b", publicKey: keys.publicKey })).rejects.toThrow(
    "the VAPID token is not a JWT",
  );
  const [, claims, signature] = token.split(".");
  const none = `${encodeJson({ typ: "JWT", alg: "none" })}.${claims}.${signature}`;
  await expect(verifyVapidToken({ token: none, publicKey: keys.publicKey, now: NOW })).rejects.toThrow(
    "the VAPID token is not ES256",
  );
  const garbage = `${encodeJson("x")}.${claims}.${signature}`;
  await expect(verifyVapidToken({ token: garbage, publicKey: keys.publicKey, now: NOW })).rejects.toThrow(
    "the VAPID token is not ES256",
  );
});

test("refuses signed claims of the wrong shape", async () => {
  const keys = await createVapidKeys();
  const pair = await importVapidKeys(keys);
  const header = encodeJson({ typ: "JWT", alg: "ES256" });
  for (const claims of [{ aud: "https://push.example.net", exp: "soon", sub: "mailto:a@example.com" }, null]) {
    const unsigned = `${header}.${encodeJson(claims)}`;
    const signature = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      pair.privateKey,
      new TextEncoder().encode(unsigned),
    );
    const token = `${unsigned}.${encodeBase64Url(new Uint8Array(signature))}`;
    await expect(verifyVapidToken({ token, publicKey: keys.publicKey, now: NOW })).rejects.toThrow(
      "the VAPID token's claims are not aud, exp and sub",
    );
  }
});
