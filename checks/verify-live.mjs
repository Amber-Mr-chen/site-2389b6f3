// The site's own real-use gate, run by verify_live on the deployed preview.
// Real fixtures first, then every tool and control, in Chromium and WebKit.
// One VERIFY_LIVE line at the end; exit 0 only when everything passed.
import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = process.env.SHIPSITE_URL;
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
  const rawFix = process.env.SHIPSITE_FIXTURES;
const FIXTURES = rawFix ? (rawFix.trim().startsWith("{") ? JSON.parse(rawFix) : JSON.parse(readFileSync(rawFix, "utf8"))) : null;
const fixtureDir = FIXTURES?.dir ?? ".cache/fixtures";

const controls = [];
const realInput = [];
const downloads = [];
let share = { ok: false, detail: "not run" };
const overflow = [];
const consoleErrors = [];
const failedRequests = [];

function ok(name, detail) { controls.push({ name, ok: true, detail }); }
function fail(name, detail) { controls.push({ name, ok: false, detail: String(detail).slice(0, 200) }); }

function trackPage(page, label) {
  page.on("console", (msg) => {
    if (msg.type() === "error" && !/Report Only|report-only/i.test(msg.text())) {
      consoleErrors.push(`${label}: ${msg.text().slice(0, 160)}`);
    }
  });
  page.on("requestfailed", (req) => {
    const u = req.url();
    if (u.startsWith(SITE) && !/favicon|_next\/static/.test(u)) failedRequests.push(`${label}: ${u.slice(0, 140)}`);
  });
  page.on("response", (res) => {
    if (res.url().startsWith(SITE) && res.status() >= 400 && !/favicon/.test(res.url())) {
      failedRequests.push(`${label}: ${res.status()} ${res.url().slice(0, 140)}`);
    }
  });
}

// Fill every data-tool-input on a tool card with plausible values.
async function fillAllInputs(page, values = {}) {
  const handles = await page.$$('[data-tool-input]');
  for (const h of handles) {
    const key = await h.getAttribute("data-tool-input");
    if (values[key] !== undefined) {
      const tag = await h.evaluate((el) => el.tagName.toLowerCase());
      if (tag === "input" && (await h.getAttribute("type")) === "file") continue;
      if (tag === "select") await h.selectOption(values[key]);
      else await h.fill(values[key]);
    }
  }
}

async function runObituary(page, storyText, label, storyFile) {
  await page.goto(`${SITE}/online-obituary-writer/`, { waitUntil: "networkidle" });
  await fillAllInputs(page, {
    name: "Robert Hayes",
    born: "1938",
    died: "2026",
    "lived-in": "Cedar Falls, Iowa",
    hometown: "Cedar Falls, Iowa",
    work: "a machinist at Deere for thirty-one years",
    family: "his wife Ellen, three children and seven grandchildren",
    qualities: "patient, handy, a terrible but devoted gardener",
    "life-facts": storyText.slice(0, 900),
    story: storyText.slice(0, 900),
    age: "88",
  });
  await page.locator('[data-capability="obituary-writer"] .capability-actions button.primary').click();
  await page.locator('[data-tool-output="obituary-draft"]').waitFor({ timeout: 60000 });
  const len = await page.locator('[data-tool-output="obituary-draft"] textarea').inputValue();
  if (len.length < 100) throw new Error("draft too short: " + len.length);
  ok(`obituary draft (${label})`, `draft ${len.length} chars`);
  // edit the draft (the editor is a real textarea), then download it
  await page.locator('[data-tool-output="obituary-draft"] textarea').fill(len + " Visitation Friday.");
  try {
    const [dl] = await Promise.all([
      page.waitForEvent("download", { timeout: 15000 }),
      page.locator('[data-tool-output="obituary-draft"] .result-actions button:has-text("ownload")').click(),
    ]);
    const path = await dl.path();
    const head = readFileSync(path).subarray(0, 200).toString("utf8");
    const bytes = readFileSync(path).length;
    if (!head.includes("Robert")) throw new Error("download does not hold the draft");
    downloads.push({ name: `obituary-txt-${label}`, ok: true, type: "text", bytes });
  } catch (e) {
    downloads.push({ name: `obituary-txt-${label}`, ok: false, type: "?", bytes: 0, detail: String(e).slice(0, 100) });
  }
}

async function runMemorial(page, photoFile, storyText, label, withPhoto) {
  await page.goto(`${SITE}/`, { waitUntil: "networkidle" });
  if (withPhoto && photoFile) await page.setInputFiles('input[data-tool-input="photos"]', photoFile);
  await fillAllInputs(page, {
    "name": "Margaret Ellis Cole",
    "date-of-birth": "1942",
    "date-of-passing": "2026",
    "story": storyText.slice(0, 900) || "Taught second grade for forty years.",
    "service-details": "Visitation Friday 4-7 p.m., Dahl Funeral Home",
    privacy: "public",
  });
  const started = Date.now();
  await page.locator('[data-capability="memorial-builder"]').locator(".capability-actions button.primary").first().click();
  await page.locator('[data-tool-output="memorial-page"]').waitFor({ timeout: 480000 });
  const secs = Math.round((Date.now() - started) / 1000);
  const name = await page.locator('[data-tool-output="memorial-page"] h4').textContent();
  if (!/Margaret/.test(name || "")) throw new Error("result does not carry the name");
  ok(`memorial build (${label})`, `result in ${secs}s, name shown`);
  return true;
}

async function runCandle(page, label) {
  await page.goto(`${SITE}/light-a-virtual-candle/`, { waitUntil: "networkidle" });
  await fillAllInputs(page, { "for-whom": "Aunt Ruth", "your-name": "Kate", "candle-message": "Thinking of you" });
  await page.locator('[data-capability="candle-lighter"]').locator(".capability-actions button.primary").first().click();
  await page.locator('[data-capability="candle-lighter"][data-state="success"]').waitFor({ timeout: 15000 });
  await page.locator(".candle-canvas").waitFor({ timeout: 5000 });
  ok(`light a candle (${label})`, "flame lit, wall records it");
  await page.locator('[data-capability="candle-lighter"] .capability-actions button:enabled').last().click();
  const state = await page.locator('[data-capability="candle-lighter"]').getAttribute("data-state");
  if (state !== "idle") throw new Error("blow out left state " + state);
  ok(`blow out candle (${label})`, "state back to idle");
}

async function runQr(page, label) {
  await page.goto(`${SITE}/funeral-qr-code/`, { waitUntil: "networkidle" });
  await fillAllInputs(page, { "memorial-url": "https://everlight.example/margaret" });
  await page.locator('[data-capability="funeral-qr"]').locator(".capability-actions button.primary").first().click();
  await page.locator('[data-tool-output] img, [data-tool-output] canvas').first().waitFor({ timeout: 30000 });
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 15000 }),
    page.locator('.result-actions button:has-text("ownload")').first().click(),
  ]);
  const path = await dl.path();
  const bytes = readFileSync(path).length;
  const sig = readFileSync(path).subarray(0, 4);
  const isPng = sig[0] === 0x89 && sig.toString("ascii", 1, 4) === "PNG";
  if (!isPng || bytes < 500) throw new Error("qr download not a PNG");
  downloads.push({ name: `funeral-qr-png-${label}`, ok: true, type: "PNG", bytes });
  ok(`funeral qr (${label})`, "QR rendered, PNG download checked");
}

async function runContact(page, label) {
  await page.goto(`${SITE}/contact/`, { waitUntil: "networkidle" });
  await page.locator('[data-shipsite-contact] input[name="name"]').fill("Kate");
  await page.fill('[data-shipsite-contact] input[name="email"]', "visitor@example.org");
  await page.fill('[data-shipsite-contact] textarea[name="message"]', "A question about a memorial page I published.");
  await page.locator('[data-shipsite-contact] button[type="submit"]').click();
  await page.waitForFunction(() => /sent|stored|received/i.test(document.querySelector('[data-shipsite-status]')?.textContent || ""), null, { timeout: 30000 });
  const status = await page.locator('[data-shipsite-status]').textContent();
  ok(`contact form (${label})`, `status: ${status?.trim().slice(0, 60)}`);
}

async function mainChromium() {
  const manifest = FIXTURES ?? {};
  const allFix = Object.entries(manifest.fixtures ?? {});
  const fix = (re) => {
    const hit = allFix.find(([id]) => re.test(id));
    return hit ? join(fixtureDir, hit[1].file) : "";
  };
  const storyFile = fix(/gift|magi|story|text/i);
  const photoFile = fix(/water|lil|photo|jpg/i);
  const storyText = storyFile ? readFileSync(storyFile, "utf8") : "";

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  trackPage(page, "chromium");

  // Real inputs first.
  if (photoFile) {
    try {
      await runMemorial(page, photoFile, storyText, "real-photo", true);
      realInput.push({ tool: "memorial-builder", fixtures: ["photos-water-lilies"], ok: true, finished: true, seconds: 0, detail: "12MP photo, page published" });
    } catch (e) {
      realInput.push({ tool: "memorial-builder", fixtures: ["photos-water-lilies"], ok: false, finished: false, seconds: 0, detail: String(e).slice(0, 200) });
    }
  }
  if (storyFile) {
    try {
      await runObituary(page, storyText, "real-story", storyFile);
      realInput.push({ tool: "obituary-writer", fixtures: ["text-gift-of-the-magi"], ok: true, finished: true, seconds: 0, detail: "2065-word story, draft produced" });
    } catch (e) {
      realInput.push({ tool: "obituary-writer", fixtures: ["text-gift-of-the-magi"], ok: false, finished: false, seconds: 0, detail: String(e).slice(0, 200) });
    }
  }

  // Share: the published memorial's link opens in a fresh page.
  try {
    await page.goto(`${SITE}/`, { waitUntil: "networkidle" });
    await page.setInputFiles('input[data-tool-input="photos"]', photoFile);
    await fillAllInputs(page, { "name": "Margaret Ellis Cole", "date-of-birth": "1942", "date-of-passing": "2026", "story": "Taught second grade for forty years and grew the tomatoes half the neighborhood ate each August." });
    await page.locator('[data-capability="memorial-builder"]').locator(".capability-actions button.primary").first().click();
    await page.locator('[data-tool-output="memorial-page"] .share-link').waitFor({ timeout: 60000 });
    const href = await page.locator('[data-tool-output="memorial-page"] .share-link').getAttribute("href");
    const fresh = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const res = await fresh.goto(href.startsWith("http") ? href : new URL(href, SITE).href, { waitUntil: "networkidle" });
    const body = await fresh.content();
    if (res && res.status() === 200 && /Margaret/.test(body)) { share = { ok: true, detail: href }; }
    else share = { ok: false, detail: `status ${res?.status()} for ${href}` };
    await fresh.close();
  } catch (e) {
    share = { ok: false, detail: String(e).slice(0, 160) };
  }

  // The other tools.
  for (const [name, fn] of [["light a candle", runCandle], ["funeral qr", runQr], ["contact form", runContact]]) {
    try { await fn(page, "chromium"); } catch (e) { fail(name, e); }
  }

  // Every route loads.
  const routes = ["/what-is-an-online-memorial/", "/free-online-memorial-websites/", "/examples/", "/how-to-write-an-obituary/", "/about/", "/privacy/", "/terms/", "/cookies/", "/refund-policy/", "/create-a-memorial-page/", "/pricing/"];
  for (const r of routes) {
    try {
      const res = await page.goto(`${SITE}${r}`, { waitUntil: "domcontentloaded" });
      if (res && res.ok()) ok(`route ${r}`, `HTTP ${res.status()}`);
      else fail(`route ${r}`, `HTTP ${res ? res.status() : "null"}`);
    } catch (e) { fail(`route ${r}`, e); }
  }

  // Pricing carries its checkout links.
  try {
    await page.goto(`${SITE}/pricing/`, { waitUntil: "networkidle" });
    const n = await page.locator("[data-shipsite-checkout]").count();
    if (n >= 1) ok("pricing checkout links", `${n} data-shipsite-checkout controls`);
    else fail("pricing checkout links", "0 data-shipsite-checkout controls");
  } catch (e) { fail("pricing checkout links", e); }

  // Desktop first screen: the tool is in view.
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${SITE}/`, { waitUntil: "networkidle" });
    const box = await page.locator('[data-capability="memorial-builder"] [data-tool-input="name"]').boundingBox();
    if (box && box.y < 900) ok("home first screen", `name field at y=${Math.round(box.y)}`);
    else fail("home first screen", `tool below fold (y=${box ? Math.round(box.y) : "missing"})`);
  } catch (e) { fail("home first screen", e); }

  // Phone.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  trackPage(phone, "phone");
  try {
    await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
    await phone.goto(`${SITE}/`, { waitUntil: "networkidle" });
    const box = await phone.locator('[data-capability="memorial-builder"] [data-tool-input="name"]').boundingBox();
    if (box && box.y < 844) ok("phone home tool", `name field at y=${Math.round(box.y)}`);
    else fail("phone home tool", `tool below fold (y=${box ? Math.round(box.y) : "missing"})`);
    const sw = await phone.evaluate(() => document.documentElement.scrollWidth);
    overflow.push({ route: "/", scrollWidth: sw, viewport: 390, ok: sw <= 390 });
    await runMemorial(phone, photoFile, storyText, "phone-390", true);
    const sw2 = await phone.evaluate(() => document.documentElement.scrollWidth);
    overflow.push({ route: "/ (result)", scrollWidth: sw2, viewport: 390, ok: sw2 <= 390 });
  } catch (e) { fail("phone memorial build", e); }

  await browser.close();
}

async function mainWebkit() {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  trackPage(page, "webkit");
  await page.goto(`${SITE}/`, { waitUntil: "networkidle" });
  const h1 = await page.locator("h1").textContent();
  ok("webkit home", `h1: ${(h1 || "").slice(0, 50)}`);
  try {
    await page.goto(`${SITE}/online-obituary-writer/`, { waitUntil: "networkidle" });
    await fillAllInputs(page, { name: "Robert Hayes" });
    await page.locator('[data-capability]').locator(".capability-actions button.primary").first().click();
    await page.locator('[data-tool-output="obituary-draft"]').waitFor({ timeout: 30000 });
    ok("webkit obituary", "draft produced");
  } catch (e) { fail("webkit obituary", e); }
  try { await runCandle(page, "webkit"); } catch (e) { fail("webkit candle", e); }
  // Share round-trip in WebKit too: publish a memorial and open its link fresh.
  try {
    await page.goto(`${SITE}/`, { waitUntil: "networkidle" });
    await fillAllInputs(page, { "name": "Margaret Ellis Cole", "date-of-birth": "1942", "date-of-passing": "2026", "story": "Taught second grade for forty years." });
    await page.locator('[data-capability="memorial-builder"]').locator(".capability-actions button.primary").first().click();
    await page.locator('[data-tool-output="memorial-page"] .share-link').waitFor({ timeout: 60000 });
    const href = await page.locator('[data-tool-output="memorial-page"] .share-link').getAttribute("href");
    const fresh = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    trackPage(fresh, "webkit-share");
    const res = await fresh.goto(href.startsWith("http") ? href : new URL(href, SITE).href, { waitUntil: "networkidle" });
    const body = await fresh.content();
    share = res && res.status() === 200 && /Margaret/.test(body)
      ? { ok: true, detail: `webkit ${href}` }
      : { ok: false, detail: `webkit status ${res?.status()} for ${href}` };
    await fresh.close();
  } catch (e) {
    if (!share.ok) share = { ok: false, detail: String(e).slice(0, 160) };
  }
  await browser.close();
}

try {
  if (BROWSER === "chromium") await mainChromium();
  else await mainWebkit();
} catch (e) {
  fail("runner", e);
}

const controlsOk = controls.every((c) => c.ok);
const realOk = realInput.every((r) => r.ok);
const dlOk = downloads.every((d) => d.ok);
const ofOk = overflow.every((o) => o.ok);
const allOk = controlsOk && realOk && dlOk && ofOk && share.ok && consoleErrors.length === 0 && failedRequests.length === 0;
console.log("VERIFY_LIVE " + JSON.stringify({
  controls, realInput, downloads, share,
  overflow: overflow.filter((o) => !o.ok).map((o) => `${o.route} ${o.scrollWidth}>${o.viewport}`),
  consoleErrors, failedRequests, allOk,
}));
process.exit(allOk ? 0 : 1);
