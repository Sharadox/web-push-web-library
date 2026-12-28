import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// end-to-end-encryption-web-library (base64url) is the application's own copy, never a second one: a peer dependency
// taking every 0.5 release and no prerelease, and a released 0.5 caret for this library's own tests (the release's
// `channel-use latest` writes it), so the copy an application installs is always the one used.
const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
const NAME = "@sharadox/end-to-end-encryption-web-library";

test("end-to-end-encryption-web-library is a peer dependency taking every 0.5 release, a released 0.5 for the tests", () => {
  expect(manifest.peerDependencies?.[NAME]).toBe("^0.5.0");
  expect(manifest.devDependencies?.[NAME]).toMatch(/^\^0\.5\.\d+$/);
  expect(manifest.dependencies?.[NAME]).toBeUndefined();
});
