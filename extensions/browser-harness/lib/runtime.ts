import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { redactText, redactValue } from "./redaction.js";
import type { BrowserHarnessParams } from "./schema.js";

export interface HarnessRunOptions { cwd: string; signal?: AbortSignal; }
export interface HarnessArtifact { path: string; absolutePath: string; kind: "image" | "pdf" | "file"; mediaType?: string; sizeBytes?: number; }
export interface HarnessResult { content: { type: "text"; text: string }[]; details: Record<string, unknown>; isError?: boolean; }

const DEFAULT_MAX_BYTES = 24_000;
const SAFE_HELPER = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function validateInput(p: BrowserHarnessParams): string | undefined {
  if (!p || typeof p !== "object") return "params must be an object";
  if (p.action === "cdp" && !p.method) return "action=cdp requires method";
  if (p.action === "js" && !p.expression) return "action=js requires expression";
  if (p.action === "helper" && (!p.helper || !SAFE_HELPER.test(p.helper))) return "action=helper requires a safe helper name";
  if ((p.action === "screenshot" || p.action === "pdf") && p.outputPath && p.outputPath.includes("\0")) return "outputPath contains NUL";
  return undefined;
}

function artifactPath(cwd: string, requested: string | undefined, ext: string): string {
  const fallback = join(cwd, ".pi", "artifacts", `browser-harness-${process.pid}-${Date.now()}.${ext}`);
  return resolve(cwd, requested ?? fallback);
}

export function buildPython(params: BrowserHarnessParams, cwd: string): { code: string; artifact?: HarnessArtifact } {
  const maxBytes = params.maxBytes ?? DEFAULT_MAX_BYTES;
  const common = `import json, sys\nfrom browser_harness.helpers import *\n`;
  if (params.action === "cdp") return { code: `${common}print(json.dumps(cdp(${JSON.stringify(params.method)}, session_id=${JSON.stringify(params.sessionId ?? null)}, **${JSON.stringify(params.params ?? {})}), ensure_ascii=False))` };
  if (params.action === "js") return { code: `${common}print(json.dumps(js(${JSON.stringify(params.expression)}), ensure_ascii=False))` };
  if (params.action === "page_info") return { code: `${common}print(json.dumps(page_info(), ensure_ascii=False))` };
  if (params.action === "tabs") return { code: `${common}print(json.dumps(cdp('Target.getTargets'), ensure_ascii=False))` };
  if (params.action === "events") return { code: `${common}print(json.dumps(drain_events(), ensure_ascii=False))` };
  if (params.action === "helper") return { code: `${common}fn=globals()[${JSON.stringify(params.helper)}]\nprint(json.dumps(fn(*${JSON.stringify(params.args ?? [])}, **${JSON.stringify(params.kwargs ?? {})}), ensure_ascii=False))` };
  if (params.action === "screenshot") {
    const path = artifactPath(cwd, params.outputPath, "png");
    return { code: `${common}print(json.dumps({'path': capture_screenshot(${JSON.stringify(path)})}, ensure_ascii=False))`, artifact: { path, absolutePath: path, kind: "image", mediaType: "image/png" } };
  }
  if (params.action === "pdf") {
    const path = artifactPath(cwd, params.outputPath, "pdf");
    return { code: `${common}import base64\nr=cdp('Page.printToPDF', **${JSON.stringify(params.params ?? {})})\nopen(${JSON.stringify(path)}, 'wb').write(base64.b64decode(r['data']))\nprint(json.dumps({'path': ${JSON.stringify(path)}}))`, artifact: { path, absolutePath: path, kind: "pdf", mediaType: "application/pdf" } };
  }
  return { code: "" };
}

async function runProcess(command: string, args: string[], stdin: string, options: HarnessRunOptions): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return await new Promise((resolvePromise) => {
    const child = spawn(command, args, { cwd: options.cwd, stdio: ["pipe", "pipe", "pipe"], signal: options.signal });
    let stdout = "", stderr = "";
    child.stdout.setEncoding("utf8").on("data", d => stdout += d);
    child.stderr.setEncoding("utf8").on("data", d => stderr += d);
    child.on("error", e => resolvePromise({ code: 1, stdout, stderr: String(e) }));
    child.on("close", code => resolvePromise({ code, stdout, stderr }));
    child.stdin.end(stdin);
  });
}

export async function runBrowserHarness(params: BrowserHarnessParams, options: HarnessRunOptions): Promise<HarnessResult> {
  const error = validateInput(params);
  if (error) return { content: [{ type: "text", text: `browser_harness validation failed: ${error}` }], details: { error, params: redactValue(params) as object }, isError: true };
  if (params.action === "doctor" || params.action === "reload") {
    const proc = await runProcess("browser-harness", [params.action === "doctor" ? "doctor" : "--reload"], "", options);
    const text = redactText((proc.stdout || proc.stderr).trim());
    return { content: [{ type: "text", text }], details: { action: params.action, exitCode: proc.code, stderr: redactText(proc.stderr) }, isError: proc.code !== 0 };
  }
  const { code, artifact } = buildPython(params, options.cwd);
  if (artifact) await mkdir(dirname(artifact.absolutePath), { recursive: true });
  const proc = await runProcess("browser-harness", [], code, options);
  const raw = proc.stdout.trim();
  let data: unknown = raw;
  try { data = raw ? JSON.parse(raw) : null; } catch {}
  const redacted = redactValue(data);
  const serialized = JSON.stringify(redacted, null, 2) ?? "null";
  const artifacts: HarnessArtifact[] = artifact ? [artifact] : [];
  let visible = serialized;
  if (Buffer.byteLength(visible) > (params.maxBytes ?? DEFAULT_MAX_BYTES)) {
    const spill = artifactPath(options.cwd, params.outputPath, "json");
    await mkdir(dirname(spill), { recursive: true });
    await writeFile(spill, serialized);
    artifacts.push({ path: spill, absolutePath: spill, kind: "file", mediaType: "application/json", sizeBytes: Buffer.byteLength(serialized) });
    visible = JSON.stringify({ spilled: true, path: spill, bytes: Buffer.byteLength(serialized) }, null, 2);
  }
  const text = proc.code === 0 ? `browser_harness ${params.action} ok\n${visible}` : `browser_harness ${params.action} failed\n${redactText(proc.stderr || raw)}`;
  return { content: [{ type: "text", text }], details: { action: params.action, result: redacted, artifacts, exitCode: proc.code, stderr: redactText(proc.stderr) }, isError: proc.code !== 0 };
}
