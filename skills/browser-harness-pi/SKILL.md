---
name: browser-harness-pi
description: Direct browser control via Pi's native browser_harness tool. Use when the user wants to automate, scrape, test, inspect, screenshot, or interact with web pages through browser-harness/CDP in their already-running Chrome.
---

# browser-harness for Pi

Use Pi's native `browser_harness` tool for direct browser control through browser-harness/CDP. This is a thin bridge to the user's real Chrome session, not a Playwright-style automation framework.

For task-specific helper code, use browser-harness' editable `agent-workspace/agent_helpers.py`. For setup or connection problems, use `browser_harness` with `action: "doctor"` and read browser-harness `install.md` if needed.

## Native tool shape

Prefer native tool calls instead of shell heredocs.

```json
{ "action": "helper", "helper": "new_tab", "args": ["https://docs.browser-use.com"] }
```

```json
{ "action": "helper", "helper": "wait_for_load" }
```

```json
{ "action": "page_info" }
```

```json
{ "action": "screenshot", "outputPath": ".pi/artifacts/page.png" }
```

```json
{ "action": "helper", "helper": "click_at_xy", "args": [320, 480] }
```

```json
{ "action": "cdp", "method": "Page.navigate", "params": { "url": "https://example.com" } }
```

```json
{ "action": "js", "expression": "document.title" }
```

## Default workflow

1. Open a new tab for first navigation:

```json
{ "action": "helper", "helper": "new_tab", "args": ["https://example.com"] }
```

Do not use `goto_url` for first navigation unless the user explicitly wants the active tab changed.

2. Wait and inspect:

```json
{ "action": "helper", "helper": "wait_for_load" }
```

```json
{ "action": "page_info" }
```

3. Screenshot before acting:

```json
{ "action": "screenshot", "outputPath": ".pi/artifacts/current.png" }
```

4. Prefer visible coordinate actions:

```json
{ "action": "helper", "helper": "click_at_xy", "args": [500, 360] }
```

5. Verify after every meaningful action with another screenshot or `page_info`.

## What works best

- Screenshots first. Use them to understand the page, locate visible targets, and verify state.
- Coordinate clicks first. `click_at_xy` uses Chrome compositor-level input, so it works through iframes, shadow DOM, and cross-origin content better than selector-first habits.
- Use `js` for page inspection/extraction when visual coordinates are the wrong tool.
- Use raw `cdp` for capabilities not covered by helpers.
- Use `http_get` via `helper` for static/bulk HTTP work instead of driving a browser unnecessarily.
- If the current target is stale or internal, call:

```json
{ "action": "helper", "helper": "ensure_real_tab" }
```

## Common helper calls

```json
{ "action": "helper", "helper": "new_tab", "args": ["https://example.com"] }
```

```json
{ "action": "helper", "helper": "goto_url", "args": ["https://example.com"] }
```

```json
{ "action": "helper", "helper": "wait_for_load" }
```

```json
{ "action": "helper", "helper": "click_at_xy", "args": [100, 200] }
```

```json
{ "action": "helper", "helper": "type_text", "args": ["hello"] }
```

```json
{ "action": "helper", "helper": "fill_input", "args": ["input[name=email]", "user@example.com"], "kwargs": { "timeout": 3 } }
```

```json
{ "action": "helper", "helper": "dispatch_key", "args": ["body", "Enter"] }
```

```json
{ "action": "helper", "helper": "upload_file", "args": ["input[type=file]", "/absolute/path/to/file.pdf"] }
```

```json
{ "action": "helper", "helper": "http_get", "args": ["https://example.com"] }
```

## Artifacts and large output

Use explicit artifact paths for screenshots and PDFs:

```json
{ "action": "screenshot", "outputPath": ".pi/artifacts/login-page.png" }
```

```json
{ "action": "pdf", "outputPath": ".pi/artifacts/page.pdf" }
```

Large structured results are spilled to files by the Pi extension instead of flooding model context. Read the returned artifact path if you need the full result.

## Interaction skills from browser-harness

If you struggle with a mechanic, consult browser-harness `interaction-skills/` docs in the upstream checkout:

- `connection.md`
- `cookies.md`
- `cross-origin-iframes.md`
- `dialogs.md`
- `downloads.md`
- `drag-and-drop.md`
- `dropdowns.md`
- `iframes.md`
- `network-requests.md`
- `print-as-pdf.md`
- `profile-sync.md`
- `screenshots.md`
- `scrolling.md`
- `shadow-dom.md`
- `tabs.md`
- `uploads.md`
- `viewport.md`

Translate their Python helper examples into `browser_harness` native tool calls with `action: "helper"`, `action: "cdp"`, or `action: "js"`.

## Remote browsers

Remote browser helpers remain available through `action: "helper"` if browser-harness is configured and `BROWSER_USE_API_KEY` is set. Use a distinct `BU_NAME` per isolated browser session. Remote cloud browsers bill until stopped or timed out.

Examples:

```json
{ "action": "helper", "helper": "start_remote_daemon", "args": ["work"] }
```

Then ensure later calls run with the intended browser-harness environment/session as configured by the user.

## Safety

- Do not collect or print cookies, auth headers, localStorage tokens, passwords, credentials, or sensitive URLs unless the user explicitly asks and it is necessary.
- If redirected to a login wall, stop and ask the user. Do not infer or type credentials from screenshots.
- The Pi extension redacts model-visible output, but avoiding secret collection is still required.
- Do not write secrets into domain skills or reusable helper files.

## Design constraints

- Keep the extension/tool usage thin and direct.
- Do not build a manager layer, retry framework, browser supervisor, or fake high-level automation API.
- Prefer raw CDP strings over typed wrappers.
- Put task-specific reusable code in `agent-workspace/agent_helpers.py`.
- Prefer compositor-level clicks and screenshots before framework-specific DOM hacks.

## Domain skills

Domain skills are opt-in in browser-harness with `BH_DOMAIN_SKILLS=1`. When enabled and the task is site-specific, inspect `agent-workspace/domain-skills/<site>/` before inventing an approach. If `goto_url` returns skill filenames, read those files.

If you learn a durable site-specific trick, add it under `agent-workspace/domain-skills/<site>/` without secrets, diary-style narration, or brittle pixel coordinates.
