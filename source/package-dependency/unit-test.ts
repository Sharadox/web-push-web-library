import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// end-to-end-encryption-web-library (base64url) is the site's own copy, never a second one: a peer dependency open to
// every version from 0.3.0, installed here only for this library's own tests.
const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
const NAME = "@sharadox/end-to-end-encryption-web-library";

test("end-to-end-encryption-web-library is a peer dependency from 0.3.0, kept for the tests, never a dependency", () => {
  expect(manifest.peerDependencies?.[NAME]).toBe(">=0.3.0");
  expect(manifest.devDependencies?.[NAME]).toBeDefined();
  expect(manifest.dependencies?.[NAME]).toBeUndefined();
});
