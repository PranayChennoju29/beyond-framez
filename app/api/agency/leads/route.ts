import { cleanText, messageFor, parseEnquiry, serviceNames } from "@/components/agency/enquiry";

const maxBytes = 16 * 1024;
const windowMs = 60_000;
const attempts = new Map<string, { until: number; count: number }>();

// Best-effort per-instance throttling. Bound the cache even without a proxy.
function limited(request: Request) {
  const now = Date.now();
  const address = (request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0] || "local").slice(0, 64);
  const bucket = attempts.get(address);
  if (bucket && bucket.until > now) return ++bucket.count > 8;
  if (attempts.size >= 2048) {
    for (const [key, item] of attempts) if (item.until <= now) attempts.delete(key);
    if (attempts.size >= 2048) return true;
  }
  attempts.set(address, { until: now + windowMs, count: 1 });
  return false;
}

async function boundedJson(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode()) as unknown;
}

function contactFor(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const data = input as Record<string, unknown>;
  if (data.consent !== true) return null;
  const email = cleanText(data.email, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;

  if (data.source === "contact") {
    const name = cleanText(data.name, 120);
    const company = cleanText(data.company, 160);
    const subject = cleanText(data.subject, 200);
    const message = cleanText(data.message, 3000, true);
    if (!name || !subject || !message || (data.company && !company)) return null;
    return { name, email, company: company || null, subject, message };
  }

  if (data.source !== "chat" && data.source !== "register") return null;
  const enquiry = parseEnquiry(data.enquiry);
  if (!enquiry) return null;
  const source = data.source === "chat" ? "Website chatbot" : "Registration page";
  return {
    name: enquiry.name,
    email,
    company: enquiry.company,
    subject: ("Project enquiry — " + serviceNames(enquiry.services)).slice(0, 160),
    message: [messageFor(enquiry), "", "Source: " + source,
      "Consent to save and follow up: " + new Date().toISOString()].join("\n"),
  };
}

function result(status: number) {
  return Response.json({ saved: status === 201 }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && URL.parse(origin)?.host !== request.headers.get("host"))) return result(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return result(415);
  if (limited(request)) return result(429);

  const row = contactFor(await boundedJson(request).catch(() => null));
  if (!row) return result(400);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return result(503);

  try {
    const endpoint = new URL("/rest/v1/Contacts", url);
    if (endpoint.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(endpoint.hostname)) return result(503);
    // Use only the existing public insert permission. Never request stored rows.
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: key,
        ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify([row]),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
      cache: "no-store",
    });
    return result(response.ok ? 201 : 503);
  } catch {
    return result(503);
  }
}
