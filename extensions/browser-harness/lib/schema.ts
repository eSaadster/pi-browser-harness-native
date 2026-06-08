export const BROWSER_HARNESS_PARAMS = {
  type: "object",
  additionalProperties: false,
  properties: {
    action: { type: "string", enum: ["cdp", "js", "helper", "page_info", "tabs", "events", "screenshot", "pdf", "doctor", "reload"] },
    method: { type: "string", description: "Raw CDP method, e.g. Page.navigate or DOM.getDocument." },
    params: { type: "object", additionalProperties: true, description: "Raw CDP params." },
    sessionId: { type: "string", description: "Optional CDP session id for target-scoped commands." },
    expression: { type: "string", description: "JavaScript expression/body for Runtime.evaluate via browser-harness js()." },
    awaitPromise: { type: "boolean" },
    helper: { type: "string", description: "Name of a pre-imported browser-harness helper to call." },
    args: { type: "array", items: {} },
    kwargs: { type: "object", additionalProperties: true },
    outputPath: { type: "string", description: "File path for screenshot/PDF or large result spill." },
    maxBytes: { type: "number", minimum: 512, maximum: 2000000, description: "Maximum model-visible JSON bytes before spilling to an artifact file." }
  },
  required: ["action"]
} as const;

export interface BrowserHarnessParams {
  action: "cdp" | "js" | "helper" | "page_info" | "tabs" | "events" | "screenshot" | "pdf" | "doctor" | "reload";
  method?: string;
  params?: Record<string, unknown>;
  sessionId?: string;
  expression?: string;
  awaitPromise?: boolean;
  helper?: string;
  args?: unknown[];
  kwargs?: Record<string, unknown>;
  outputPath?: string;
  maxBytes?: number;
}
