const SECRET_KEY_RE = /(cookie|set-cookie|authorization|proxy-authorization|x-api-key|api[_-]?key|token|secret|password|passwd|credential|session|bearer|jwt|auth)/i;
const URL_SECRET_PARAM_RE = /([?&](?:access_token|refresh_token|id_token|token|api_key|apikey|key|code|password|secret|session|sig|signature|auth)=)([^&#\s]+)/gi;
const BEARER_RE = /\b(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi;
const BASIC_RE = /\b(Basic\s+)[A-Za-z0-9+/=-]+/gi;
const COOKIE_RE = /\b((?:Cookie|Set-Cookie)\s*:\s*)[^\n\r]+/gi;

export function redactText(text: string): string {
  return text
    .replace(URL_SECRET_PARAM_RE, "$1[REDACTED]")
    .replace(BEARER_RE, "$1[REDACTED]")
    .replace(BASIC_RE, "$1[REDACTED]")
    .replace(COOKIE_RE, "$1[REDACTED]");
}

export function redactValue(value: unknown): unknown {
  if (typeof value === "string") return redactText(value);
  if (Array.isArray(value)) return value.map(redactValue);
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    out[key] = SECRET_KEY_RE.test(key) ? "[REDACTED]" : redactValue(entry);
  }
  return out;
}
