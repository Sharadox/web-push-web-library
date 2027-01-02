import { execFileSync } from "node:child_process";
import { expect, test } from "vitest";

// end-to-end-encryption-web-library (base64url) is the application's own copy, never a second one: a peer dependency
// taking every 0.6 release and no prerelease, and a 0.6 for this library's own tests (a released caret, which release-all
// writes, or a 0.6 build pinned exactly), so the copy an application installs is always the one used. The committed
// package.json is read: continuous integration points the checkout's at linked libraries (same-branch linking).
const manifest = JSON.parse(execFileSync("git", ["show", "HEAD:package.json"], { encoding: "utf8" })) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
const NAME = "@sharadox/end-to-end-encryption-web-library";

test("end-to-end-encryption-web-library is a peer dependency taking every 0.6 release, a 0.6 for the tests", () => {
  expect(manifest.peerDependencies?.[NAME]).toBe("^0.6.0");
  expect(manifest.devDependencies?.[NAME]).toMatch(/^(\^0\.6\.\d+|0\.6\.\d+-[\w.-]+)$/);
  expect(manifest.dependencies?.[NAME]).toBeUndefined();
});
