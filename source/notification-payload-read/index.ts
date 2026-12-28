import type { PushNotificationPayload } from "@sharadox/web-push-web-library/notification-payload-read/type";

const OPTIONAL = ["body", "url", "tag"] as const;

/**
 * Reads a push message's text as a `{ title, body, url, tag }` notification: null when it is not JSON, has no
 * title, or has a field that is not text. Other fields are left out.
 *
 * @example
 * import { readNotificationPayload } from "@sharadox/web-push-web-library/notification-payload-read";
 * readNotificationPayload('{"title":"Dentist","url":"/en/event/1"}'); // { title: "Dentist", url: "/en/event/1" }
 */
export function readNotificationPayload(text: string | null): PushNotificationPayload | null {
  let value: unknown;
  try {
    value = JSON.parse(text ?? "");
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.title !== "string" || record.title === "") return null;
  const payload: PushNotificationPayload = { title: record.title };
  for (const field of OPTIONAL) {
    const fieldValue = record[field];
    if (fieldValue === undefined) continue;
    if (typeof fieldValue !== "string") return null;
    payload[field] = fieldValue;
  }
  return payload;
}
