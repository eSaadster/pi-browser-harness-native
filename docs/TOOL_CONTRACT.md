# browser_harness tool contract

Input is a compact JSON object with required `action`.

Examples:

```json
{ "action": "cdp", "method": "Page.navigate", "params": { "url": "https://example.com" } }
```

```json
{ "action": "js", "expression": "document.title" }
```

```json
{ "action": "screenshot", "outputPath": ".pi/artifacts/home.png" }
```

Result shape follows Pi tool conventions:

- `content[0].text`: short redacted human-readable summary.
- `details.action`: executed action.
- `details.result`: redacted structured result when small enough.
- `details.artifacts`: saved screenshot/PDF/spill files.
- `isError`: true for validation or harness process failures.

The extension is deliberately a CDP bridge. It does not translate CDP into a synthetic high-level automation API.
