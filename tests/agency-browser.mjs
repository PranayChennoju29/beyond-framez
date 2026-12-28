import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
require("tsx/cjs/api").register();
const { POST } = require("../app/api/agency/enquiries/route.ts");
const base = new URL(process.env.BF_BASE || "http://localhost:3107");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));

const script = "https://script.google.com/macros/s/mock/exec";
process.env.GOOGLE_APPS_SCRIPT_URL = script;
process.env.GOOGLE_APPS_SCRIPT_SECRET = crypto.randomUUID();
delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
delete process.env.TURNSTILE_SECRET_KEY;
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const saved = new Map();
const requests = [];
let loseResponse = true;
let rejectOnce = false;
const errors = [];

// Only the in-process handler can receive a form. Its Google transport is replaced entirely.
globalThis.fetch = async (url, init) => {
  if (url !== script) {
    errors.push("Unexpected server fetch");
    return new Response(null, { status: 403 });
  }
  const { requestId, secret, ...data } = JSON.parse(init.body);
  if (secret !== process.env.GOOGLE_APPS_SCRIPT_SECRET) errors.push("Missing credential");
  if (rejectOnce) {
    rejectOnce = false;
    return Response.json({ success: false, message: "hidden failure" });
  }
  const duplicate = saved.has(requestId);
  if (!duplicate) saved.set(requestId, { ...data, leadId: "BF-MOCK-" + (saved.size + 1) });
  return Response.json({ success: true, duplicate, leadId: saved.get(requestId).leadId });
};

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--hide-scrollbars", "--disable-gpu"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => errors.push(error.message));
  await page.context().route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (new URL(page.url()).pathname === "/photographer" &&
      (url.pathname.startsWith("/api/agency/") || ["script.google.com", "script.googleusercontent.com"].includes(url.hostname))) {
      errors.push("Photographer requested the agency backend");
      return route.abort();
    }
    if (url.origin !== base.origin) return route.abort();
    if (req.method() === "GET" || req.method() === "HEAD") return route.continue();
    if (url.pathname !== "/api/agency/enquiries") {
      if (url.pathname.startsWith("/api/")) errors.push("Unexpected API");
      return route.abort();
    }
    const data = req.postDataJSON();
    if ("secret" in data) errors.push("Browser supplied a secret");
    requests.push(data);
    const result = await POST(new Request(req.url(), {
      method: "POST", headers: { "content-type": "application/json", host: base.host, origin: base.origin },
      body: req.postData(),
    }));
    await new Promise(resolve => setTimeout(resolve, 450));
    if (loseResponse) {
      loseResponse = false;
      return route.abort("failed");
    }
    return route.fulfill({ status: result.status, contentType: "application/json", body: await result.text() });
  });

  const open = async path => {
    const response = await page.goto(new URL(path, base).href, { waitUntil: "networkidle", timeout: 120000 });
    assert.equal(response.status(), 200);
    await page.evaluate(() => document.fonts.ready);
  };
  const checkLayout = async (label, fullPage = false) => {
    await page.waitForTimeout(480);
    const overflow = await page.evaluate(() => [...document.querySelectorAll("main,form,dialog[open],fieldset,input:not([tabindex='-1']),textarea,select")]
      .filter(node => node.getBoundingClientRect().width && (node.getBoundingClientRect().right > innerWidth + 1 ||
        node.getBoundingClientRect().left < -1 || (node.matches("form,fieldset,dialog") && node.scrollWidth > node.clientWidth + 2)))
      .map(node => node.tagName + " " + node.getAttribute("name")));
    assert.deepEqual(overflow, [], label + " overflowed " + overflow.join(", "));
    if (process.env.BF_SHOTS) await page.screenshot({ path: join(process.env.BF_SHOTS, label + ".png"), fullPage,
      style: "nextjs-portal { display: none !important }" });
  };
  const button = (name, root = page) => root.getByRole("button", { name, exact: true });
  const input = (name, root = page) => root.locator('[name="' + name + '"]');
  const next = async () => button("Continue").click();
  const size = async (width, height) => page.setViewportSize({ width, height });
  const success = async (root, index) => {
    const id = "BF-MOCK-" + index;
    await root.getByText(id, { exact: true }).waitFor();
    const link = root.getByRole("link", { name: "Continue to WhatsApp" });
    const url = new URL(await link.getAttribute("href"));
    assert.equal(url.origin + url.pathname, "https://wa.me/917981469473");
    const text = url.searchParams.get("text");
    const submitted = [...saved.values()][index - 1];
    for (const value of [id, submitted.fullName, ...submitted.services, submitted.requirements]) assert.ok(text.includes(value));
    if (submitted.budget) assert.ok(text.includes(submitted.budget));
    assert.ok(!text.includes(submitted.mobile));
  };

  await open("/register?service=web&utm_source=campaign&utm_medium=social&utm_campaign=test&utm_content=video&utm_term=launch");
  assert.equal(await page.locator("dialog").count(), 0);
  assert.equal(await page.locator("nav").count(), 0);
  await checkLayout("step1");
  await next();
  assert.equal(await input("fullName").evaluate(node => node.validity.valid), false);
  await input("fullName").fill("Sample Person");
  await input("mobile").fill("000");
  await next();
  assert.equal(await input("mobile").evaluate(node => node.validity.valid), false);
  await input("mobile").fill("+91 (000) 000-0000");
  await next();
  await input("businessName").fill("Sample Business");
  const unnamed = page.getByRole("checkbox", { name: /doesn’t have/ });
  await unnamed.check();
  assert.equal(await input("businessName").inputValue(), "Not yet named");
  await unnamed.uncheck();
  assert.equal(await input("businessName").inputValue(), "Sample Business");
  await input("industry").fill("Studio");
  await input("location").fill("City, State");
  await input("website").fill("https://example.com");
  await input("socialMedia").fill("https://example.org\nhttps://example.com/social");
  await input("businessStage").selectOption("Planning");
  await size(768, 1024);
  await checkLayout("step2");
  await next();
  assert.equal(await button("Website Development").getAttribute("aria-pressed"), "true");
  await button("Website Development").click();
  await next();
  await page.getByText("Choose at least one service.").waitFor();
  const options = page.locator("[data-services] button");
  assert.equal(await options.count(), 12);
  for (const service of await options.all()) await service.click();
  await input("businessGoal").fill("Show the product range");
  await input("requirements").fill("Website + launch video #1");
  for (const [name, value] of Object.entries({
    "web.features": "Booking", "app.platforms": "Android", "marketing.adBudget": "Separate",
    "social.platforms": "Instagram", "production.expectedDate": "2028-01-01", "editing.quantity": "4",
    "motion.references": "https://example.com/film", "branding.deliverables": "Logo", "reels.style": "Fast cuts",
    "hospitality.shootLocation": "Hotel", "growth.priorities": "Reach", "other.service": "Removed",
  })) await input(name).fill(value);
  await input("web.domain").selectOption("No");
  await size(320, 640);
  await checkLayout("step3-all");
  await button("Other").click();
  assert.equal(await input("other.service").count(), 0);
  await next();
  await button("₹25,000–₹50,000").click();
  await button("Within a month").click();
  await checkLayout("step4");
  await button("Back").click();
  assert.equal(await input("app.platforms").inputValue(), "Android");
  await next();
  await next();
  assert.equal(await input("marketingConsent").isChecked(), false);
  await checkLayout("step5");
  await button("Edit Business information").click();
  await input("location").fill("Edited location");
  await next();
  await next();
  await next();
  await input("preferredContact").selectOption("Email");
  await input("referralSource").fill("A friend");
  await button("Submit business enquiry").click();
  assert.equal(await input("email").evaluate(node => node.validity.valid), false);
  await input("email").fill("test@example.com");
  await button("Submit business enquiry").click();
  assert.equal(requests.length, 0);
  await input("consent").check();
  await button("Submit business enquiry").click();
  await button("Submitting…").waitFor();
  await button("Retry submission").waitFor();
  assert.equal(await input("email").inputValue(), "test@example.com");
  await button("Retry submission").click();
  await success(page, 1);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].requestId, requests[1].requestId);
  assert.equal(saved.size, 1);
  const registered = [...saved.values()][0];
  assert.equal(registered.mobile, "+910000000000");
  assert.equal(registered.source, "registration");
  assert.equal(registered.location, "Edited location");
  assert.equal(registered.marketingConsent, false);
  assert.equal(Object.keys(registered.serviceDetails).length, 11);
  assert.ok(!registered.serviceDetails.other);
  assert.deepEqual([registered.utmSource, registered.utmMedium, registered.utmCampaign, registered.utmContent, registered.utmTerm],
    ["campaign", "social", "test", "video", "launch"]);
  await checkLayout("register-success");
  console.log("Five steps, conditional fields, edit, validation, mobile, UTM, retry and deduplication passed");

  await size(390, 844);
  await open("/contact?service=motion");
  const contact = page.locator("main form");
  assert.equal(await button("Motion Graphics & VFX", contact).getAttribute("aria-pressed"), "true");
  await input("fullName", contact).fill("Sample Person");
  await input("mobile", contact).fill("0000000000");
  await input("email", contact).fill("test@example.com");
  await input("requirements", contact).fill("Motion design & titles");
  await button("Send message", contact).click();
  assert.equal(requests.length, 2);
  await input("consent", contact).check();
  rejectOnce = true;
  await button("Send message", contact).click();
  await button("Retry submission", contact).waitFor();
  assert.equal(await input("requirements", contact).inputValue(), "Motion design & titles");
  assert.equal(await contact.getByText("hidden failure").count(), 0);
  await button("Retry submission", contact).click();
  await success(page.locator("main"), 2);
  assert.equal(requests[2].source, "contact");
  assert.equal(requests[2].requestId, requests[3].requestId);
  console.log("Contact with preselection, required consent and application error retry passed");

  await page.emulateMedia({ reducedMotion: "reduce" });
  const launch = button("Open WhatsApp project chat");
  const dialog = page.getByRole("dialog");
  const answer = async () => button("Continue", dialog).click();
  await launch.focus();
  await page.keyboard.press("Enter");
  await button("Website Development", dialog).waitFor();
  assert.equal(await dialog.getByRole("link", { name: "Skip to WhatsApp" }).getAttribute("href"), "https://wa.me/917981469473");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await launch.click();
  await button("Website Development", dialog).click();
  await answer();
  await button("Restart chat", dialog).click();
  assert.equal(await button("Website Development", dialog).getAttribute("aria-pressed"), "false");
  await button("Branding & Creative Design", dialog).click();
  await button("App Development", dialog).click();
  await answer();
  await input("fullName", dialog).fill("Sample Person");
  await answer();
  await input("mobile", dialog).fill("0000000000");
  await button("Previous question", dialog).click();
  assert.equal(await input("fullName", dialog).inputValue(), "Sample Person");
  await answer();
  await answer();
  await button("Not yet named", dialog).click();
  await answer();
  await button("Need consultation", dialog).click();
  await answer();
  await input("requirements", dialog).fill("An app + identity #2");
  await button("Review", dialog).click();
  await checkLayout("chat-review");
  await button("Save enquiry", dialog).click();
  assert.equal(requests.length, 4);
  await input("consent", dialog).check();
  await button("Save enquiry", dialog).click();
  await success(dialog, 3);
  await checkLayout("chat-success");
  assert.equal(requests[4].source, "chatbot");
  assert.equal(requests[4].email, "");
  assert.equal(saved.size, 3);
  assert.equal(new Set(requests.map(request => request.requestId)).size, 3);
  await button("Close chat", dialog).click();
  console.log("Chat, keyboard, reduced motion, quick replies, restart, back, consent and WhatsApp drafts passed");

  await size(1440, 900);
  await open("/register?service=production");
  await input("fullName").fill("Sample Person");
  await input("mobile").fill("0000000000");
  await next();
  await unnamed.check();
  await next();
  await input("requirements").fill("A short film");
  await next();
  await next();
  await input("preferredContact").selectOption("Phone");
  await input("consent").check();
  await input("marketingConsent").check();
  await button("Submit business enquiry").click();
  await success(page, 4);
  const phoneLead = [...saved.values()][3];
  assert.equal(phoneLead.preferredContact, "Phone");
  assert.equal(phoneLead.email, "");
  assert.equal(phoneLead.businessName, "Not yet named");
  assert.equal(phoneLead.budget, "");
  assert.equal(phoneLead.timeline, "");
  assert.equal(phoneLead.marketingConsent, true);
  assert.equal(phoneLead.utmCampaign, "test");
  await checkLayout("desktop-success");
  console.log("Optional fields, campaign retention across pages and separate marketing opt-in passed");

  for (const path of ["/", "/services", "/about", "/portfolio"]) {
    await open(path);
    assert.equal(await page.locator("nav").count(), 1);
    assert.equal(await page.locator("#agency-navigation").count(), 1);
    assert.equal(await launch.count(), 1);
    assert.ok(await page.locator('a[href="/register"]').count() > 0);
  }

  const campaign = () => page.evaluate(() => sessionStorage.getItem("beyond-framez:campaign"));
  const previousCampaign = await campaign();
  const checkPhotographer = async () => {
    await page.locator("nav").filter({ hasText: "Vamshi Photography" }).waitFor();
    assert.equal(await page.locator("nav").count(), 1);
    assert.equal(await launch.count(), 0);
    assert.equal(await page.locator('#agency-navigation, #clients, #client-logos, a[href="/register"], dialog[aria-label*="Beyond Framez"], [name="faxNumber"]').count(), 0);
    assert.equal(await page.locator("main").evaluate(node => getComputedStyle(node).getPropertyValue("--chat-size")), "");
    assert.equal(await campaign(), previousCampaign);
  };
  await open("/photographer?utm_source=photographer");
  await checkPhotographer();

  // Exercise client-side navigation and unmount the agency page with its chat open.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await page.locator("#clients").scrollIntoViewIfNeeded();
  const logos = page.locator("#client-logos ul:not([aria-hidden]) img");
  assert.equal(await logos.count(), 8);
  await logos.evaluateAll(images => Promise.all(images.map(image => image.decode())));
  const client = page.getByRole("link", { name: "Vishwakarma Parinayam", exact: true });
  assert.equal(await client.getAttribute("href"), "https://vishwakarmaparinayam.com/");
  assert.equal(await client.getAttribute("target"), "_blank");
  const waitForCarousel = state => page.waitForFunction(expected =>
    document.querySelector("#client-logos").getAnimations({ subtree: true })
      .some(animation => animation instanceof CSSAnimation && animation.playState === expected), state);
  await page.mouse.move(0, 0);
  await waitForCarousel("running");
  await button("Pause client logos").click();
  await waitForCarousel("paused");
  await button("View all clients").focus();
  await page.keyboard.press("Tab");
  assert.ok(await client.evaluate(link => {
    const box = link.getBoundingClientRect();
    return document.activeElement === link && box.left >= 0 && box.right <= innerWidth;
  }));
  await button("View all clients").click();
  assert.equal(await page.locator("#client-logos li:visible").count(), 8);
  assert.ok(await client.isVisible());
  await launch.click();
  await button("Website Development", dialog).waitFor();
  await page.goBack();
  await checkPhotographer();
  assert.deepEqual(errors, []);
  console.log("Navigation, client logos and photographer isolation on direct load and browser back passed");
} finally {
  await browser.close();
}
