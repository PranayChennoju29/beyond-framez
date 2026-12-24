import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "@/app/api/agency/leads/route";
import { messageFor } from "@/components/agency/enquiry";
import { chatWithMessage, directChat } from "@/components/agency/whatsapp";

const enquiry = {
  name: "Test & Team",
  company: "Personal project",
  services: ["web", "editing"],
  budget: "₹50,000",
  requirements: "Website + video #2. తెలుగు\nA 50% cut.",
};
const lead = { email: "test@example.com", source: "chat", consent: true, enquiry };

function post(value: unknown, headers: Record<string, string> = {}) {
  return POST(new Request("https://example.com/api/agency/leads", {
    method: "POST",
    headers: { host: "example.com", origin: "https://example.com", "content-type": "application/json", ...headers },
    body: JSON.stringify(value),
  }));
}

test("WhatsApp draft round-trips special characters without leaking the follow-up email", () => {
  const text = messageFor(enquiry);
  const url = new URL(chatWithMessage(text));
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.origin + url.pathname, directChat);
  assert.deepEqual([...url.searchParams], [["text", text]]);
  for (const value of [enquiry.name, enquiry.company, enquiry.budget, enquiry.requirements,
    "Website & App Development", "Video Editing & Post-production"]) assert.ok(text.includes(value));
  assert.ok(!text.includes(lead.email));
});

test("invalid submissions never reach persistence", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 201 }));
  assert.equal((await post(lead, { origin: "https://other.example" })).status, 403);
  assert.equal((await post(lead, { "content-type": "text/plain" })).status, 415);
  for (const bad of [
    { consent: false }, { consent: "true" }, { email: "invalid" }, { source: "unknown" },
    { enquiry: { ...enquiry, name: " " } }, { enquiry: { ...enquiry, services: ["unsupported"] } },
    { enquiry: { ...enquiry, requirements: "x".repeat(801) } }, { junk: "x".repeat(17000) },
  ]) {
    const response = await post({ ...lead, ...bad }, { "x-real-ip": "192.0.2.1" });
    assert.equal(response.status, 400);
  }
  assert.equal((await post(lead, { "x-real-ip": "192.0.2.1" })).status, 429);
  assert.equal(fetch.mock.callCount(), 0);
});

test("only the five existing Contacts fields are written and server errors stay private", async t => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://database.example.com";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-only";
  t.after(() => {
    if (url) process.env.NEXT_PUBLIC_SUPABASE_URL = url;
    else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (key) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = key;
    else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  let fail = false;
  const rows: Record<string, string>[] = [];
  t.mock.method(globalThis, "fetch", async (endpoint: URL, init: RequestInit) => {
    assert.equal(endpoint.href, "https://database.example.com/rest/v1/Contacts");
    assert.equal(init.method, "POST");
    assert.equal(new Headers(init.headers).get("Prefer"), "return=minimal");
    if (fail) return new Response("internal database error", { status: 500 });
    rows.push(...JSON.parse(String(init.body)));
    return new Response(null, { status: 201 });
  });

  for (const source of ["chat", "register"]) {
    const response = await post({ ...lead, source, extra: "ignored" });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { saved: true });
  }
  assert.equal(rows.length, 2);
  assert.deepEqual(Object.keys(rows[0]).sort(), ["company", "email", "message", "name", "subject"]);
  assert.ok(rows[0].message.includes(messageFor(enquiry)));
  assert.match(rows[0].message, /Website chatbot/);
  assert.match(rows[1].message, /Registration page/);
  assert.match(rows[1].message, /Consent to save/);
  fail = true;
  const failure = await post(lead);
  assert.equal(failure.status, 503);
  assert.deepEqual(await failure.json(), { saved: false });
});
