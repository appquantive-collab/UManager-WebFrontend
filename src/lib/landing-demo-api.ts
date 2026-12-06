import { z } from "zod";
import { API_BASE_URL } from "./api";
import type { SupportedLanguageCode } from "./i18n";

export const DEMO_LIMIT = 10;
export const DEMO_STORAGE_KEY = "voicemunshi.website-demo.v1";
const BASE_URL = import.meta.env.VITE_DEMO_API_BASE_URL ?? (import.meta.env.DEV ? "/website-api" : API_BASE_URL);
const messageSchema = z.object({ requestId: z.string().uuid(), role: z.enum(["user", "assistant"]), content: z.string().min(1).max(1200) });
const stateSchema = z.object({ used: z.number().int().min(0).max(DEMO_LIMIT), limit: z.literal(DEMO_LIMIT), remaining: z.number().int().min(0).max(DEMO_LIMIT), messages: z.array(messageSchema).max(20) });
const savedSchema = stateSchema.extend({ sessionId: z.string().uuid() });
export type DemoState = z.infer<typeof stateSchema>;
export type DemoMessage = z.infer<typeof messageSchema>;
export type SavedDemo = z.infer<typeof savedSchema>;

export class DemoApiError extends Error {
  code?: string;
  /** HTTP status; 0 when the network or the server could not be reached. */
  status: number;
  constructor(message: string, code?: string, status = 0) { super(message); this.code = code; this.status = status; }
}

/** Worth sending the same message again (same request ID, so it never costs an extra chat). */
export const isRetryable = (error: unknown) => error instanceof DemoApiError && [0, 409, 502, 503, 504].includes(error.status);

export function readSavedDemo(): SavedDemo {
  try {
    const saved = savedSchema.safeParse(JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) ?? "null"));
    if (saved.success) return saved.data;
  } catch { /* The demo still works for this visit if storage is disabled. */ }
  const fresh: SavedDemo = { sessionId: crypto.randomUUID(), used: 0, limit: DEMO_LIMIT, remaining: DEMO_LIMIT, messages: [] };
  saveDemo(fresh);
  return fresh;
}

export function saveDemo(state: SavedDemo) {
  try { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state)); } catch { /* Private browsing may disable storage. */ }
}

async function request(path: string, body: unknown) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 60_000);
  try {
    // Anonymous requests never carry a signed-in business's credentials or data.
    const response = await fetch(`${BASE_URL}/munshi/demo${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: controller.signal });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new DemoApiError(typeof result.error === "string" ? result.error : "Munshi couldn’t connect. Please try again.", result.code, response.status);
    return result;
  } catch (error) {
    if (error instanceof DemoApiError) throw error;
    throw new DemoApiError("Munshi couldn’t connect. Please retry your message. Retries won’t use an extra chat.");
  } finally { window.clearTimeout(timeout); }
}

export async function getDemoState(sessionId: string): Promise<DemoState> {
  return stateSchema.parse(await request("/state", { sessionId }));
}

export async function sendDemoMessage(input: { sessionId: string; requestId: string; question: string; lang: SupportedLanguageCode }): Promise<DemoState> {
  return stateSchema.parse(await request("", input));
}

export async function transcribeDemoVoice(blob: Blob, durationMs: number, language: SupportedLanguageCode): Promise<string> {
  const form = new FormData();
  form.append("audio", blob, `demo.${blob.type.includes("mp4") ? "m4a" : "webm"}`);
  form.append("lang", language);
  form.append("kind", "text");
  form.append("purpose", "chat");
  form.append("durationMs", String(Math.round(durationMs)));
  const response = await fetch(`${BASE_URL}/munshi/transcribe`, { method: "POST", body: form, signal: AbortSignal.timeout(30_000) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || typeof result.text !== "string") throw new Error("Couldn’t hear that clearly. Please try again or type your message.");
  const text = result.text.trim();
  if (!text || /^(thank you\.?|thanks for watching!?|you\.?|\.+)$/i.test(text)) throw new Error("No speech detected. Please try again or type your message.");
  return text;
}
