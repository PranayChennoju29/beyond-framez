import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { POST } from "@/app/api/agency/enquiries/route";
import { checkConnection } from "@/app/api/agency/enquiries/apps-script.mjs";
import { activeDetails, budgets, empty, messageFor, options } from "@/components/agency/lead";
import { chatWithMessage } from "@/components/agency/whatsapp";

const deployment = "https://script.google.com/macros/s/test-only/exec";
const env = process.env;
const secret = crypto.randomUUID();
beforeEach(() => {
  process.env = { ...env, GOOGLE_APPS_SCRIPT_URL: deployment, GOOGLE_APPS_SCRIPT_SECRET: secret };
  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
});
after(() => { process.env = env; });

const lead = {
  ...empty, fullName: "Sample & Team", businessName: "Not yet named", mobile: "+91 (000) 000-0000",
  consent: true, source: "registration", requestId: crypto.randomUUID(),
  services: ["Website Development", "App Development"], budget: budgets[1],
  requirements: "New site + an app #1\nతెలుగు", serviceDetails: { web: { domain: "No" } },
  utmSource: "sample", utmCampaign: "Launch",
};

let address = 1;
function post(patch: Record<string, unknown> = {}, headers: Record<string, string> = {}, raw?: string) {
  return POST(new Request("https://example.com/api/agency/enquiries", {
    method: "POST",
    headers: { host: "example.com", origin: "https://example.com", "content-type": "application/json",
      "x-real-ip": "192.0.2." + address++, ...headers },
    body: raw ?? JSON.stringify({ ...lead, ...patch }),
  }));
}
const ok = { success: true, leadId: "BF-2026-001", message: "Enquiry submitted successfully" };

test("registration, contact and chatbot use the exact script contract with Supabase absent", async t => {
  const calls: { url: string; init: RequestInit }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Response.json({ ...ok, emailStatus: "failed", internal: "do not return" });
  });
  for (const source of ["registration", "contact", "chatbot"]) {
    const response = await post({ source, businessName: source === "contact" ? "" : lead.businessName,
      email: source === "contact" ? "visitor@example.com" : "", faxNumber: "", turnstileToken: "" });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, leadId: ok.leadId, duplicate: false });
  }
  assert.equal(calls.length, 3);
  assert.equal(calls[0].url, deployment);
  const data = JSON.parse(String(calls[0].init.body));
  assert.deepEqual(data, { ...lead, secret, mobile: "+910000000000", utmMedium: "", utmContent: "", utmTerm: "" });
  assert.equal(calls[0].init.method, "POST");
  assert.ok(calls[0].init.signal instanceof AbortSignal);
});

test("reject bad consent, source, service details, lengths, spam and secret injection before any forwarding", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(ok));
  for (const bad of [
    { consent: "true" }, { consent: false }, { marketingConsent: "yes" }, { source: "chat" },
    { requestId: "" }, { requestId: null }, { secret: "from-browser" }, { faxNumber: "robot" },
    { fullName: " " }, { fullName: "X\nY" }, { fullName: "x".repeat(101) }, { mobile: "123" },
    { mobile: "0000000000000000" }, { mobile: "x0000000000" }, { services: [] }, { services: ["unknown"] },
    { services: ["Website Development", "Website Development"] }, { requirements: "x".repeat(2001) },
    { serviceDetails: [] }, { serviceDetails: { motion: { duration: "20" } } },
    { serviceDetails: { web: { extra: true } } }, { serviceDetails: { web: { domain: "wrong" } } },
    { serviceDetails: { web: { features: "x".repeat(301) } } }, { email: "no" },
    { preferredContact: "Email" }, { preferredContact: " Email " }, { source: "contact" },
    { website: "javascript:void(0)" }, { socialMedia: "https://example.com\ninvalid" },
    { budget: "unknown" }, { timeline: "unknown" }, { businessStage: "unknown" }, { businessName: "" },
    { utmTerm: "x".repeat(151) }, { turnstileToken: "x".repeat(2049) },
    { services: ["Video Production"], serviceDetails: { production: { expectedDate: "2026-02-30" } } },
  ]) assert.equal((await post(bad)).status, 400);
  assert.equal((await post({}, {}, "{")).status, 400);
  assert.equal((await post({}, {}, "x".repeat(50000))).status, 400);
  assert.equal((await post({}, { origin: "https://different.example" })).status, 403);
  assert.equal((await post({}, { "sec-fetch-site": "cross-site" })).status, 403);
  assert.equal((await post({}, { "content-type": "text/plain" })).status, 415);
  for (let i = 0; i < 9; i++) {
    const response = await post({ consent: false }, { "x-real-ip": "198.51.100.42" });
    assert.equal(response.status, i === 8 ? 429 : 400);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("only follows Google's content redirect, strips POST body and accepts stored duplicate", async t => {
  let destination = "https://script.googleusercontent.com/macros/echo?test=1";
  const fetch = t.mock.method(globalThis, "fetch", async (url: URL | string) =>
    String(url) === deployment ? Response.redirect(destination, 302) : Response.json({ ...ok, duplicate: true }));
  assert.deepEqual(await (await post()).json(), { success: true, leadId: ok.leadId, duplicate: true });
  const follow = fetch.mock.calls[1].arguments;
  assert.equal(String(follow[0]), destination);
  assert.equal(follow[1]?.method, "GET");
  assert.equal(follow[1]?.body, undefined);
  destination = "https://wrong.example";
  assert.equal((await post()).status, 502);
  assert.equal(fetch.mock.callCount(), 3);
});

test("lost responses, timeouts and transient errors replay the identical request at most once", async t => {
  const responses = [
    () => { throw new DOMException("lost response", "TimeoutError"); }, () => Response.json({ ...ok, duplicate: true }),
    () => new Response("error", { status: 503 }), () => Response.json(ok),
    () => { throw new Error("offline"); }, () => { throw new Error("offline"); },
  ];
  const fetch = t.mock.method(globalThis, "fetch", async () => responses.shift()!());
  assert.equal((await post()).status, 200);
  assert.equal((await post()).status, 200);
  assert.equal((await post()).status, 503);
  assert.equal(fetch.mock.callCount(), 6);
  for (const call of fetch.mock.calls) assert.equal(call.arguments[1]?.body, fetch.mock.calls[0].arguments[1]?.body);
});

test("HTTP 200 cannot mask a script failure or an absent reference, and errors stay private", async t => {
  let value: unknown;
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(value));
  for (value of [{ success: false, message: secret }, { success: true }, { ...ok, success: "true" },
    { ...ok, leadId: "<test>" }, { ...ok, leadId: secret }]) {
    const response = await post();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { success: false });
  }
  assert.equal(fetch.mock.callCount(), 5);
});

test("missing or invalid server configuration fails closed", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(ok));
  delete process.env.GOOGLE_APPS_SCRIPT_SECRET;
  assert.equal((await post()).status, 503);
  process.env.GOOGLE_APPS_SCRIPT_SECRET = secret;
  delete process.env.GOOGLE_APPS_SCRIPT_URL;
  assert.equal((await post()).status, 503);
  process.env.GOOGLE_APPS_SCRIPT_URL = "https://wrong.example/exec";
  assert.equal((await post()).status, 503);
  assert.equal(fetch.mock.callCount(), 0);
});

test("connection check tests authentication without any lead data or consent", async t => {
  const results = [
    { success: false, message: "Unauthorized request" },
    { success: false, message: "Request ID is missing" },
    { success: false, message: "Unknown error" }, ok,
  ];
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(results.shift()));
  assert.equal(await checkConnection(), "credential");
  assert.equal(await checkConnection(), "validation");
  assert.equal(await checkConnection(), "unexpected");
  assert.equal(await checkConnection(), "unexpected");
  for (const call of fetch.mock.calls) {
    assert.equal(call.arguments[0], deployment);
    const body = JSON.parse(String(call.arguments[1]?.body));
    assert.deepEqual(Object.keys(body).sort(), ["consent", "secret"]);
    assert.equal(body.consent, false);
    assert.ok(body.secret === secret);
  }
});

test("credential rejection is not retried or exposed to the browser or server log", async t => {
  const log = t.mock.method(console, "error", () => {});
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ success: false, message: "Unauthorized request " + secret }));
  const response = await post();
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { success: false });
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(log.mock.callCount(), 1);
  assert.ok(!JSON.stringify(log.mock.calls[0].arguments).includes(secret));
});

test("Turnstile requires both keys, a verified token, the correct action and matching hostname", async t => {
  let result = { success: false, action: "agency_enquiry", hostname: "example.com" };
  const fetch = t.mock.method(globalThis, "fetch", async (url: string) =>
    url === deployment ? Response.json(ok) : Response.json(result));
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "test-public";
  assert.equal((await post()).status, 503);
  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  process.env.TURNSTILE_SECRET_KEY = crypto.randomUUID();
  assert.equal((await post()).status, 503);
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "test-public";
  assert.equal((await post()).status, 403);
  const challenge = { turnstileToken: "mock-token" };
  assert.equal((await post(challenge)).status, 403);
  result = { ...result, success: true, hostname: "other.example" };
  assert.equal((await post(challenge)).status, 403);
  result = { ...result, hostname: "example.com", action: "other" };
  assert.equal((await post(challenge)).status, 403);
  result.action = "agency_enquiry";
  assert.equal((await post(challenge)).status, 200);
  assert.equal(fetch.mock.calls.filter(call => call.arguments[0] === deployment).length, 1);
  assert.ok(!String(fetch.mock.calls.at(-1)?.arguments[1]?.body).includes("mock-token"));
});

test("only selected details are included, formula input is escaped and the draft is URL encoded", async t => {
  const values = activeDetails({ ...lead, serviceDetails: { ...lead.serviceDetails, app: { features: "" },
    branding: { deliverables: "old value" } } });
  assert.deepEqual(values, lead.serviceDetails);
  assert.equal(options.length, 12);
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(ok));
  assert.equal((await post({ requirements: "=1+1" })).status, 200);
  assert.equal(JSON.parse(String(fetch.mock.calls[0].arguments[1]?.body)).requirements, "'=1+1");
  const message = messageFor(lead, ok.leadId);
  const url = new URL(chatWithMessage(message));
  assert.equal(url.origin + url.pathname, "https://wa.me/917981469473");
  assert.deepEqual([...url.searchParams], [["text", message]]);
  for (const item of [ok.leadId, lead.fullName, lead.requirements, lead.budget, ...lead.services]) assert.ok(message.includes(item));
  assert.ok(!message.includes(lead.mobile));
});
