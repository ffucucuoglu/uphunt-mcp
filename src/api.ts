/**
 * Thin HTTP client over the UpHunt public API.
 *
 * Auth is the same `x-api-key` header the REST docs describe. The base URL is
 * overridable for local development against a dev server.
 */
const BASE_URL = process.env.UPHUNT_API_BASE_URL || "https://uphunt.io";
const API_KEY = process.env.UPHUNT_API_KEY || "";

const MISSING_KEY_MESSAGE =
  "UPHUNT_API_KEY is not set. Get a key from https://uphunt.io/dashboard (Settings → API) and add it " +
  'to your MCP config under "env": { "UPHUNT_API_KEY": "up_..." }. ' +
  "get_market_stats works without a key.";

/** stderr only: stdout carries the MCP protocol. The server still starts, so clients can list its tools. */
export function warnIfNoApiKey(): void {
  if (!API_KEY) console.error(`uphunt-mcp: ${MISSING_KEY_MESSAGE}`);
}

export async function apiGet(path: string): Promise<unknown> {
  if (!API_KEY) throw new Error(MISSING_KEY_MESSAGE);
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "content-type": "application/json",
      "x-api-key": API_KEY,
    },
  });
  const text = await res.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "error" in body && typeof (body as any).error === "string"
        ? (body as any).error
        : `HTTP ${res.status}`;
    if (res.status === 401) {
      throw new Error(
        "Unauthorized: your UPHUNT_API_KEY was rejected. Generate a fresh key at https://uphunt.io/dashboard (Settings → API).",
      );
    }
    throw new Error(`GET ${path}: ${message}`);
  }
  return body;
}
