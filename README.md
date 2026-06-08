# pi-browser-harness-native

Native Pi extension exposing `browser-harness` as the first-class `browser_harness` tool.

The extension intentionally preserves browser-harness' philosophy: one thin bridge to Chrome DevTools Protocol, editable harness helpers, and no large Playwright-style abstraction layer.

## Tool actions

- `page_info` — compact URL/title/viewport/scroll inspection.
- `tabs` — raw `Target.getTargets`.
- `events` — drain browser-harness events.
- `cdp` — direct CDP method call with `method`, `params`, optional `sessionId`.
- `js` — evaluate small JavaScript through browser-harness `js()`.
- `helper` — call an existing browser-harness helper by name with `args`/`kwargs`.
- `screenshot` — save PNG artifact via `capture_screenshot(outputPath)`.
- `pdf` — save PDF artifact via `Page.printToPDF`.
- `doctor` / `reload` — run harness diagnostics or restart daemon.

Large JSON results spill to `.pi/artifacts/*.json` (or `outputPath`) instead of flooding model context. Screenshots and PDFs are returned in structured artifact metadata.

## Safety

Model-visible text and structured details redact cookies, auth headers, bearer/basic credentials, token-like keys, passwords, and sensitive URL query parameters. Avoid intentionally collecting secrets unless the user explicitly requests it.

## Bundled Pi skill

This package includes `skills/browser-harness-pi/SKILL.md`, a Pi-tailored version of the upstream browser-harness skill. It translates shell heredoc workflows into native `browser_harness` tool calls and preserves the screenshot/coordinate-click/CDP-first philosophy.

## Install browser-harness first

This Pi extension is only a native wrapper. It does **not** vendor browser-harness. The `browser_harness` tool requires the `browser-harness` executable to be available on the same `$PATH` used to launch Pi.

Recommended install options:

```bash
pipx install git+https://github.com/browser-use/browser-harness.git
```

Or editable local install:

```bash
git clone https://github.com/browser-use/browser-harness.git
cd browser-harness
python3 -m pip install -e .
```

Verify before launching Pi:

```bash
which browser-harness
browser-harness --version
browser-harness doctor
```

If `which browser-harness` works in your shell, launch Pi from that same shell, then restart Pi or run `/reload`.

## Development

```bash
npm install
npm run verify
pi --no-extensions -e .
```

`browser-harness` must be installed and configured separately; this package does not vendor or replace it.
