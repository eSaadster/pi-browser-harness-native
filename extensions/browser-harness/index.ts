import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { BROWSER_HARNESS_PARAMS, type BrowserHarnessParams } from "./lib/schema.js";
import { runBrowserHarness } from "./lib/runtime.js";

const GUIDELINES = `Use browser_harness for thin, low-level CDP access to a real Chrome session. Prefer action=page_info/tabs/events for inspection, action=cdp for direct Chrome DevTools Protocol calls, action=js for small page JavaScript, and action=helper only for browser-harness helpers. Do not invent Playwright-style abstractions. Keep outputs compact; use outputPath for screenshots, PDFs, and large captures. Never request cookies, auth headers, localStorage tokens, credentials, or sensitive URLs unless explicitly required by the user; model-visible output is redacted but avoid collecting secrets.`;

function renderCall(args: unknown): Text {
  const text = new Text("", 0, 0);
  const p = args as BrowserHarnessParams;
  const target = p.action === "cdp" ? p.method : p.action === "helper" ? p.helper : p.action;
  text.setText(`browser_harness ${p.action}${target ? `: ${target}` : ""}`);
  return text;
}

function renderResult(result: any): Text {
  const text = new Text("", 0, 0);
  const body = Array.isArray(result?.content) && result.content[0]?.text ? result.content[0].text : JSON.stringify(result);
  text.setText(body);
  return text;
}

export default function browserHarnessExtension(pi: ExtensionAPI) {
  pi.registerTool({
    name: "browser_harness",
    label: "Browser Harness",
    description: "Thin native Pi bridge to browser-harness/CDP for real Chrome sessions. Supports raw CDP, small JS evaluation, selected harness helpers, page/tabs/events inspection, screenshots, PDFs, doctor, and reload. This is intentionally low-level and direct, not a browser automation framework.",
    promptSnippet: "Control a real Chrome session through browser-harness/CDP with compact structured calls and artifact-aware results.",
    promptGuidelines: [GUIDELINES],
    parameters: BROWSER_HARNESS_PARAMS,
    renderCall(args) { return renderCall(args); },
    renderResult(result) { return renderResult(result); },
    async execute(_toolCallId, params: BrowserHarnessParams, signal, _onUpdate, ctx) {
      return await runBrowserHarness(params, { cwd: ctx.cwd, signal });
    },
  });
}
