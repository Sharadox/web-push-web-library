import { expect, test } from "vitest";
import { readNotificationPayload } from "@sharadox/web-push-web-library/notification-payload-read";

test("reads a notification from its JSON payload", () => {
  expect(
    readNotificationPayload('{"title":"Dentist","body":"In 10 minutes","url":"/en/event/1","tag":"event-1"}'),
  ).toEqual({
    title: "Dentist",
    body: "In 10 minutes",
    url: "/en/event/1",
    tag: "event-1",
  });
  expect(readNotificationPayload('{"title":"Only a title","extra":1}')).toEqual({ title: "Only a title" });
});

test.each([
  [null],
  [""],
  ["not json"],
  ["[]"],
  ["null"],
  ['{"body":"no title"}'],
  ['{"title":""}'],
  ['{"title":"x","url":5}'],
])("gives null for %j", (text) => {
  expect(readNotificationPayload(text)).toBeNull();
});
