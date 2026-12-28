import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// end-to-end-encryption-web-library (base64url) is the application's own copy, never a second one: a peer dependency
// whose range takes the development build an application pins (a prerelease, which `>=0.3.0` doesn't match) and every
// 0.5 release; this library's own tests install that build exactly (a caret on a prerelease takes the highest one,
// and `0.5.0-member-delete-rotation.27` sorts above `0.5.0-development.28`).
const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
const NAME = "@sharadox/end-to-end-encryption-web-library";

test("end-to-end-encryption-web-library is a peer dependency taking 0.5's development build, that build for the tests", () => {
  expect(manifest.peerDependencies?.[NAME]).toBe("^0.5.0-development.28");
  expect(manifest.devDependencies?.[NAME]).toBe("0.5.0-development.28");
  expect(manifest.dependencies?.[NAME]).toBeUndefined();
});
