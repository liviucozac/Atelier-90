import { NextResponse } from "next/server";

// AI photo editing (empty a room, remove marked objects, furnish a room, place a product, free prompt) via Google Gemini image models.
// Needs GEMINI_API_KEY in the environment (Vercel → Project → Settings → Environment Variables).
// Optional: GEMINI_IMAGE_MODEL (default below). Never expose the key to the browser.

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";
const BASE = process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta"; // override only for local testing

// naive per-instance rate limit; use Upstash/Redis or Firebase for a real one
const hits = new Map<string, { n: number; t: number }>();
const LIMIT = 15; // requests per IP per hour

/** Find the first base64 image anywhere in a JSON response (works for both API shapes). */
function findImage(node: unknown): { data: string; mime: string } | null {
  if (!node || typeof node !== "object") return null;
  const o = node as Record<string, unknown>;
  const inline = (o.inlineData ?? o.inline_data) as Record<string, unknown> | undefined;
  if (inline && typeof inline.data === "string") return { data: inline.data, mime: String(inline.mimeType ?? inline.mime_type ?? "image/png") };
  if (typeof o.data === "string" && o.data.length > 1000 && (o.type === "image" || String(o.mime_type ?? o.mimeType ?? "").startsWith("image"))) {
    return { data: o.data, mime: String(o.mime_type ?? o.mimeType ?? "image/png") };
  }
  for (const v of Object.values(o)) {
    const r = findImage(v);
    if (r) return r;
  }
  return null;
}

type Img = { mime: string; data: string };

async function callInteractions(key: string, prompt: string, imgs: Img[]) {
  return fetch(`${BASE}/interactions`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      input: [{ type: "text", text: prompt }, ...imgs.map((i) => ({ type: "image", mime_type: i.mime, data: i.data }))],
    }),
  });
}

async function callGenerateContent(key: string, prompt: string, imgs: Img[]) {
  return fetch(`${BASE}/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, ...imgs.map((i) => ({ inline_data: { mime_type: i.mime, data: i.data } }))] }],
      generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
    }),
  });
}

const parse = (u?: string): Img | null => {
  const m = u?.match(/^data:(image\/[a-z]+);base64,(.+)$/);
  return m ? { mime: m[1], data: m[2] } : null;
};

/** Lets the page know whether the real AI is switched on. */
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json({ on: !!process.env.GEMINI_API_KEY });
}

export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "no_key" }, { status: 501 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.t < 3600_000) {
    if (h.n >= LIMIT) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    h.n++;
  } else hits.set(ip, { n: 1, t: now });

  // image = the room photo; extra = optional reference images (e.g. a product photo)
  let body: { image?: string; extra?: string[]; prompt?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const room = parse(body.image);
  if (!room || !body.prompt) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const imgs = [room, ...(body.extra ?? []).slice(0, 2).map(parse).filter((x): x is Img => !!x)];

  try {
    let r = await callInteractions(key, body.prompt, imgs);
    // fall back to the classic endpoint if this model/account doesn't support Interactions
    if (r.status === 404 || r.status === 400) r = await callGenerateContent(key, body.prompt, imgs);
    const json = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("[ai] gemini error", r.status, JSON.stringify(json).slice(0, 500));
      return NextResponse.json({ error: "upstream", status: r.status }, { status: 502 });
    }
    const img = findImage(json);
    if (!img) return NextResponse.json({ error: "no_image" }, { status: 502 });
    return NextResponse.json({ image: `data:${img.mime};base64,${img.data}` });
  } catch (e) {
    console.error("[ai] failed", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
