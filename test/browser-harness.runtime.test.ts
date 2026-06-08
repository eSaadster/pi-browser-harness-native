import test from "node:test";
import assert from "node:assert/strict";
import { buildPython, validateInput } from "../extensions/browser-harness/lib/runtime.js";

test("validates required low-level action fields", () => {
  assert.equal(validateInput({ action: "cdp" }), "action=cdp requires method");
  assert.equal(validateInput({ action: "js" }), "action=js requires expression");
  assert.equal(validateInput({ action: "helper", helper: "bad-name" }), "action=helper requires a safe helper name");
  assert.equal(validateInput({ action: "page_info" }), undefined);
});

test("builds raw CDP bridge without wrapping protocol", () => {
  const { code } = buildPython({ action: "cdp", method: "Page.navigate", params: { url: "https://example.test" } }, process.cwd());
  assert.match(code, /cdp\("Page.navigate"/);
  assert.match(code, /https:\/\/example\.test/);
});

test("builds artifact-producing screenshot call", () => {
  const { code, artifact } = buildPython({ action: "screenshot", outputPath: "shot.png" }, "/tmp/project");
  assert.match(code, /capture_screenshot/);
  assert.equal(artifact?.kind, "image");
  assert.equal(artifact?.mediaType, "image/png");
});
