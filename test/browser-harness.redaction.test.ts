import test from "node:test";
import assert from "node:assert/strict";
import { redactText, redactValue } from "../extensions/browser-harness/lib/redaction.js";

test("redacts auth text and sensitive URL params", () => {
  const text = redactText("Authorization: Bearer abc.def?x=1\nhttps://e.test/path?token=secret&ok=1 Cookie: a=b");
  assert.match(text, /Bearer \[REDACTED\]/);
  assert.match(text, /token=\[REDACTED\]/);
  assert.match(text, /Cookie: \[REDACTED\]/);
});

test("redacts sensitive object keys recursively", () => {
  assert.deepEqual(redactValue({ ok: "yes", headers: { Authorization: "Bearer x" }, nested: [{ api_key: "k" }] }), {
    ok: "yes",
    headers: { Authorization: "[REDACTED]" },
    nested: [{ api_key: "[REDACTED]" }],
  });
});
