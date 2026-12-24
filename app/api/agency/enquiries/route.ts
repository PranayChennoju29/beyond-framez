import { isIP } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { parseSubmission } from "./validate";
import { rejectedCredential, scriptConfig, send } from "./apps-script.mjs";

export const maxDuration = 40;
const maxBytes = 48 * 1024;
const attempts = new Map<string, { until: number; count: number }>();

// The reverse proxy must replace forwarding headers. Never store lead data in this cache.
function limited(request: Request) {
  const now = Date.now();
  const ip = (request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0] || "").trim();
  const key = isIP(ip) ? ip : "local";
  const bucket = attempts.get(key);
  if (bucket && bucket.until > now) return ++bucket.count > 8;
  if (attempts.size >= 2048) {
    for (const [address, item] of attempts) if (item.until <= now) attempts.delete(address);
    if (attempts.size >= 2048) return true;
  }
  attempts.set(key, { until: now + 60_000, count: 1 });
  return false;
}

async function readBody(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(body + decoder.decode()) as unknown;
    bytes += value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
}

function reply(status: number, leadId?: string, duplicate = false) {
  return Response.json(leadId ? { success: true, leadId, duplicate } : { success: false }, {
    status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "60" } : {}) },
  });
}

async function verify(token: string, hostname: string) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!siteKey && !secret) return 200;
  if (!siteKey || !secret) return 503;
  if (!token) return 403;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: new URLSearchParams({ secret, response: token }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return 503;
    const data = await response.json();
    return data?.success === true && data.hostname === hostname && data.action === "agency_enquiry" ? 200 : 403;
  } catch {
    return 503;
  }
}

export async function POST(request: Request) {
  const host = request.headers.get("host") || new URL(request.url).host;
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && URL.parse(origin)?.host !== host)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  if (limited(request)) return reply(429);
  const input = parseSubmission(await readBody(request).catch(() => null));
  if (!input) return reply(400);

  const config = scriptConfig();
  if (!config) return reply(503);
  const { url, secret } = config;
  const verification = await verify(input.turnstileToken, URL.parse("https://" + host)?.hostname || "");
  if (verification !== 200) return reply(verification);

  // Google Sheets treats leading '=' as a formula. Escape user text before it reaches the script.
  const body = JSON.stringify({ ...input.payload, secret }, (key, value) =>
    key !== "secret" && typeof value === "string" && value.startsWith("=") ? "'" + value : value);
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await delay(300);
    try {
      const response = await send(url, body);
      if (!response) return reply(502);
      if (!response.ok) {
        if (response.status >= 500 || response.status === 408) continue;
        return reply(503);
      }
      const result = await response.json();
      if (rejectedCredential(result)) {
        console.error("Agency enquiries: Apps Script rejected authentication. Run node scripts/check-agency-connection.mjs privately.");
        return reply(503);
      }
      const id = result?.leadId;
      if (result?.success !== true || typeof id !== "string" || !/^[\w./#-]{1,100}$/.test(id) ||
        id === secret) return reply(502);
      return reply(200, id, result.duplicate === true);
    } catch {
      // A lost response can follow a successful insert. Replay the identical request ID once.
    }
  }
  return reply(503);
}
