import { expect, test, vi } from "vitest";
import { sendNotification } from "@sharadox/web-push-web-library/notification-send";
import { decryptPayload } from "@sharadox/web-push-web-library/payload-decrypt";
import { verifyVapidToken } from "@sharadox/web-push-web-library/vapid-token-verify";
import { createVapidKeys } from "@sharadox/web-push-web-library/vapid-key-create";
import { importVapidKeys } from "@sharadox/web-push-web-library/vapid-key-import";
import { RFC_8291_VECTOR } from "@sharadox/web-push-web-library/test-fixture/rfc-8291-vector";

const NOW = new Date("2026-12-28T00:00:00Z");
const ENDPOINT = "https://push.example.net/push/JzLQ3raZJfFBR0aqvOMsLrt54w4rJUsV";
const SUBSCRIPTION = {
  endpoint: ENDPOINT,
  expirationTime: null,
  keys: { p256dh: RFC_8291_VECTOR.userAgentPublicKey, auth: RFC_8291_VECTOR.authenticationSecret },
};
const USER_AGENT_KEYS = {
  publicKey: RFC_8291_VECTOR.userAgentPublicKey,
  privateKey: RFC_8291_VECTOR.userAgentPrivateKey,
  authenticationSecret: RFC_8291_VECTOR.authenticationSecret,
};
const SUBJECT = "mailto:push@example.com";

function answering(response: Response | Error) {
  const requests: Request[] = [];
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init));
    if (response instanceof Error) throw response;
    return response;
  });
  return { fetch, requests };
}

test("posts the encrypted payload with VAPID, TTL, urgency and topic, and says it was sent", async () => {
  const vapidKeys = await createVapidKeys();
  const { fetch, requests } = answering(new Response(null, { status: 201 }));
  const result = await sendNotification({
    subscription: SUBSCRIPTION,
    payload: { title: "Dentist", body: "In 10 minutes", url: "/en/event/1", tag: "event-1" },
    vapidKeys,
    subject: SUBJECT,
    timeToLive: 600,
    urgency: "high",
    topic: "event-1",
    fetch,
    now: NOW,
  });
  expect(result).toEqual({ kind: "sent", httpStatus: 201 });
  const [request] = requests;
  expect(request!.url).toBe(ENDPOINT);
  expect(request!.method).toBe("POST");
  expect(request!.headers.get("TTL")).toBe("600");
  expect(request!.headers.get("Urgency")).toBe("high");
  expect(request!.headers.get("Topic")).toBe("event-1");
  expect(request!.headers.get("Content-Encoding")).toBe("aes128gcm");
  expect(request!.headers.get("Content-Type")).toBe("application/octet-stream");
  const authorization = request!.headers.get("Authorization")!;
  const match = /^vapid t=([^,]+), k=(.+)$/.exec(authorization)!;
  expect(match[2]).toBe(vapidKeys.publicKey);
  await expect(verifyVapidToken({ token: match[1]!, publicKey: vapidKeys.publicKey, now: NOW })).resolves.toEqual({
    aud: "https://push.example.net",
    exp: NOW.getTime() / 1000 + 12 * 60 * 60,
    sub: SUBJECT,
  });
  const body = new Uint8Array(await request!.arrayBuffer());
  const plaintext = new TextDecoder().decode(await decryptPayload({ body, keys: USER_AGENT_KEYS }));
  expect(JSON.parse(plaintext)).toEqual({
    title: "Dentist",
    body: "In 10 minutes",
    url: "/en/event/1",
    tag: "event-1",
  });
});

test("sends text or bytes as they are, with imported keys, a day's TTL and normal urgency by default", async () => {
  const vapidKeys = await importVapidKeys(await createVapidKeys());
  for (const payload of ["plain text", new TextEncoder().encode("plain text")]) {
    const { fetch, requests } = answering(new Response(null, { status: 202 }));
    await expect(
      sendNotification({ subscription: SUBSCRIPTION, payload, vapidKeys, subject: SUBJECT, fetch }),
    ).resolves.toEqual({
      kind: "sent",
      httpStatus: 202,
    });
    const [request] = requests;
    expect(request!.headers.get("TTL")).toBe("86400");
    expect(request!.headers.get("Urgency")).toBe("normal");
    expect(request!.headers.has("Topic")).toBe(false);
    const body = new Uint8Array(await request!.arrayBuffer());
    expect(new TextDecoder().decode(await decryptPayload({ body, keys: USER_AGENT_KEYS }))).toBe("plain text");
  }
});

test("sends no body without a payload", async () => {
  const { fetch, requests } = answering(new Response(null, { status: 201 }));
  await sendNotification({ subscription: SUBSCRIPTION, vapidKeys: await createVapidKeys(), subject: SUBJECT, fetch });
  const [request] = requests;
  expect(request!.headers.has("Content-Encoding")).toBe(false);
  expect(request!.headers.get("Content-Length") ?? "0").toBe("0");
  expect((await request!.arrayBuffer()).byteLength).toBe(0);
});

test.each([404, 410])("says a subscription answered %i is gone, so the caller deletes it", async (status) => {
  const { fetch } = answering(new Response("no such subscription", { status }));
  await expect(
    sendNotification({
      subscription: SUBSCRIPTION,
      payload: "x",
      vapidKeys: await createVapidKeys(),
      subject: SUBJECT,
      fetch,
    }),
  ).resolves.toEqual({ kind: "gone", httpStatus: status });
});

test("says when the push service limits the rate, with Retry-After in seconds or as a date", async () => {
  const vapidKeys = await createVapidKeys();
  const options = { subscription: SUBSCRIPTION, payload: "x", vapidKeys, subject: SUBJECT, now: NOW };
  const cases: [Headers, number | null][] = [
    [new Headers({ "Retry-After": "120" }), 120],
    [new Headers({ "Retry-After": "Mon, 28 Dec 2026 00:05:00 GMT" }), 300],
    [new Headers({ "Retry-After": "Sun, 27 Dec 2026 23:00:00 GMT" }), 0],
    [new Headers({ "Retry-After": "soon" }), null],
    [new Headers(), null],
  ];
  for (const [headers, retryAfter] of cases) {
    const { fetch } = answering(new Response(null, { status: 429, headers }));
    await expect(sendNotification({ ...options, fetch })).resolves.toEqual({
      kind: "rate-limited",
      httpStatus: 429,
      retryAfter,
    });
  }
});

test("returns any other answer as failed, with its text", async () => {
  const { fetch } = answering(new Response("payload too large", { status: 413 }));
  await expect(
    sendNotification({
      subscription: SUBSCRIPTION,
      payload: "x",
      vapidKeys: await createVapidKeys(),
      subject: SUBJECT,
      fetch,
    }),
  ).resolves.toEqual({ kind: "failed", httpStatus: 413, body: "payload too large" });
});

test("returns a network error as unreachable, and uses the global fetch by default", async () => {
  const { fetch } = answering(new TypeError("fetch failed"));
  const vapidKeys = await createVapidKeys();
  await expect(sendNotification({ subscription: SUBSCRIPTION, vapidKeys, subject: SUBJECT, fetch })).resolves.toEqual({
    kind: "unreachable",
    error: "fetch failed",
  });
  const global = vi.spyOn(globalThis, "fetch").mockRejectedValue("offline");
  await expect(sendNotification({ subscription: SUBSCRIPTION, vapidKeys, subject: SUBJECT })).resolves.toEqual({
    kind: "unreachable",
    error: "offline",
  });
  expect(global).toHaveBeenCalledOnce();
  global.mockRestore();
});

test("returns a subscription of the wrong shape as invalid, without sending", async () => {
  const { fetch } = answering(new Response(null, { status: 201 }));
  await expect(
    sendNotification({
      subscription: { ...SUBSCRIPTION, endpoint: "http://push.example.net/x" },
      vapidKeys: await createVapidKeys(),
      subject: SUBJECT,
      fetch,
    }),
  ).resolves.toEqual({ kind: "invalid", reason: "the endpoint is not an https address" });
  expect(fetch).not.toHaveBeenCalled();
});

test("refuses a wrong TTL, urgency or topic before sending", async () => {
  const { fetch } = answering(new Response(null, { status: 201 }));
  const options = { subscription: SUBSCRIPTION, vapidKeys: await createVapidKeys(), subject: SUBJECT, fetch };
  await expect(sendNotification({ ...options, timeToLive: -1 })).rejects.toThrow(
    "the time to live must be a whole number of seconds, 0 or more",
  );
  await expect(sendNotification({ ...options, timeToLive: 1.5 })).rejects.toThrow(
    "the time to live must be a whole number of seconds, 0 or more",
  );
  // @ts-expect-error: not an urgency
  await expect(sendNotification({ ...options, urgency: "urgent" })).rejects.toThrow(
    "the urgency must be very-low, low, normal or high",
  );
  for (const topic of ["", "a".repeat(33), "no spaces"])
    await expect(sendNotification({ ...options, topic })).rejects.toThrow(
      "the topic must be 1 to 32 base64url characters",
    );
  expect(fetch).not.toHaveBeenCalled();
});
