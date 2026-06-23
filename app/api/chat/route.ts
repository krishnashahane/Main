import { SYSTEM } from "@/lib/knowledge";

const MODEL = "gemini-2.5-flash";
const MAX_MSGS = 40;
const MAX_LEN = 4000;

// Per-IP token bucket: 10 requests / 60s window (per warm instance — first line
// of defence against quota-burning bots; Vercel WAF covers volumetric attacks).
const RATE_LIMIT = 10;
const WINDOW_MS = 60_000;
const hits = new Map<string, { n: number; t: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (now - v.t > WINDOW_MS) hits.delete(k);
  }
  const h = hits.get(ip);
  if (!h || now - h.t > WINDOW_MS) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  h.n++;
  return h.n > RATE_LIMIT;
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches may omit Origin
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });

    const ip = (req.headers.get("x-forwarded-for") || "anon").split(",")[0].trim();
    if (rateLimited(ip))
      return new Response("Too many requests — please wait a minute.", {
        status: 429,
        headers: { "Retry-After": "60" }
      });

    const { messages, lang } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MSGS)
      return new Response("Invalid request", { status: 400 });

    const contents = [];
    for (const m of messages) {
      if (typeof m?.content !== "string" || !m.content.trim()) return new Response("Invalid request", { status: 400 });
      contents.push({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content.slice(0, MAX_LEN) }]
      });
    }

    // Failover chain: try each key in order; rotate to the next on quota/auth
    // errors (429/403) or server errors (5xx). Users only see an error when
    // every key is exhausted.
    const keys = [
      process.env.GEMINI_API_KEY,
      process.env.GEMINI_API_KEY_2,
      process.env.GEMINI_API_KEY_3,
      process.env.GEMINI_API_KEY_4
    ].filter((k): k is string => Boolean(k));
    if (keys.length === 0) return new Response("Service unavailable", { status: 503 });

    const payload = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM[lang as string] || SYSTEM.en }] },
      contents,
      generationConfig: { temperature: 0.4, maxOutputTokens: 2048 }
    });

    let r: Response | null = null;
    let lastStatus = 0;
    for (let i = 0; i < keys.length; i++) {
      r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:streamGenerateContent?alt=sse`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": keys[i] },
          body: payload
        }
      ).catch(() => null);
      if (r?.ok && r.body) break;
      lastStatus = r?.status ?? 0;
      console.error(`Gemini key #${i + 1} failed`, lastStatus, await r?.text().catch(() => ""));
      if (lastStatus !== 429 && lastStatus !== 403 && lastStatus < 500) break;
      r = null;
    }

    if (!r?.ok || !r.body) {
      if (lastStatus === 429)
        return new Response("I'm receiving a lot of questions right now — please try again in a minute.", {
          status: 429,
          headers: { "Retry-After": "60" }
        });
      return new Response("Service is temporarily busy, please retry.", { status: 502 });
    }

    const reader = r.body.getReader();
    const dec = new TextDecoder();
    const enc = new TextEncoder();
    let buf = "";

    const rs = new ReadableStream({
      async start(ctrl) {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const lines = buf.split("\n");
            buf = lines.pop() || "";
            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const data = line.slice(6).trim();
              if (!data || data === "[DONE]") continue;
              try {
                const j = JSON.parse(data);
                const t = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).filter(Boolean).join("") || "";
                if (t) ctrl.enqueue(enc.encode(t));
              } catch {}
            }
          }
        } catch {
          ctrl.enqueue(enc.encode("\n\n_Connection interrupted — please retry._"));
        } finally {
          ctrl.close();
        }
      }
    });

    return new Response(rs, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  } catch {
    return new Response("Bad request", { status: 400 });
  }
}
