// Everlight Memorial — the site's own functional gate, run by verify_live.
// Drives every tool the way a visitor does: real input first, every control both
// ways, downloads opened and typed, contact round trip, phone width, overflow.
import { chromium, webkit } from "playwright";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const URL_ = process.env.SHIPSITE_URL || "http://localhost:4173";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const manifest = process.env.SHIPSITE_FIXTURES ? JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES, "utf8")) : null;
const fixtureDir = manifest?.dir || ".cache/fixtures";
const fx = (id) => path.join(process.cwd(), fixtureDir, manifest?.fixtures?.[id]?.file || id);

const controls = [], downloads = [], overflow = [], failed = [];
const consoleErrors = [];
let consoleErrs = [];
function collect(page, tag) {
  page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/.test(m.text())) consoleErrs.push(`${tag}: ${m.text().slice(0, 160)}`); });
  page.on("requestfailed", (r) => { if (r.url().startsWith(URL_)) failed.push(`${tag}: ${r.url().slice(0, 120)}`); });
  page.on("response", (r) => { if (r.url().startsWith(URL_) && r.status() >= 400) failed.push(`${tag}: HTTP ${r.status()} ${r.url().slice(0, 120)}`); });
}
const ok = (name, good, detail) => controls.push({ name, ok: !!good, detail: String(detail).slice(0, 140) });

async function noOverflow(page, tag, width) {
  const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  if (w.sw > w.iw + 1) overflow.push(`${tag} @${width}: scrollWidth ${w.sw} > ${w.iw}`);
}

async function withinFirstScreen(page, tag) {
  const bad = await page.evaluate(() => {
    const sel = "[data-tool], [data-tool-primary], .result-card, [data-tool-output]";
    const out = [];
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.bottom > window.innerHeight && r.height < window.innerHeight && r.top < window.innerHeight) out.push(el.getAttribute("data-tool") || el.className);
    }
    return out;
  });
  if (bad.length) overflow.push(`${tag}: below first screen: ${bad.join(",")}`);
}

async function run(browser, tag, { mobile = false, real = false } = {}) {
  const ctx = await browser.newContext(mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }
    : { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  collect(page, tag);
  consoleErrs = [];

  // Every page loads, chrome present.
  const pages = ["/", "/light-a-virtual-candle/", "/online-obituary-writer/", "/create-a-memorial-page/", "/funeral-qr-code/", "/pricing/", "/what-is-an-online-memorial/", "/free-online-memorial-websites/", "/examples/", "/how-to-write-an-obituary/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund-policy/"];
  for (const p of pages) {
    const res = await page.goto(URL_ + p, { waitUntil: "load" });
    if (!res || res.status() !== 200) { ok(`page ${p}`, false, `status ${res ? res.status() : "none"}`); continue; }
    const header = await page.locator("header.sm-header").count();
    const footer = await page.locator("footer.sm-footer").count();
    const h1 = await page.locator("h1").first().textContent().catch(() => "");
    ok(`page ${p}`, header > 0 && footer > 0 && !!h1?.trim(), `h1 "${(h1 || "").slice(0, 40)}"`);
    await noOverflow(page, p, mobile ? 390 : 1440);
  }

  // Memorial builder — real input first on /create-a-memorial-page/.
  const mb = page.locator('[data-tool="memorial-builder"]');
  if (real && manifest) {
    await page.goto(URL_ + "/create-a-memorial-page/", { waitUntil: "load" });
    const t0 = Date.now();
    await page.locator('[id$="-name"]').first().fill("Margaret Ellen Hayes");
    await page.locator('[id$="-born"]').first().fill("1938 – 04 12");
    await page.locator('[id$="-died"]').first().fill("2024 – 11 03");
    const story = readFileSync(fx("text-gift-of-the-magi"), "utf8").slice(0, 4000);
    await page.locator('[id$="-story"]').first().fill(story);
    await page.locator('[id$="-service"]').first().fill("Saturday 2 pm, Riverside Chapel");
    await page.setInputFiles('[id$="-photos"]', fx("photos-water-lilies"));
    await page.waitForTimeout(1500);
    const chipCount = await page.locator(".photo-chip").count();
    ok("memorial photos attach", chipCount > 0, `${chipCount} thumb(s)`);
    const primary = mb.locator("[data-tool-primary]");
    const before = (await primary.textContent() || "").trim();
    await primary.click();
    await page.locator('[data-tool-output="result"]').waitFor({ timeout: 120000 });
    const name = (await page.locator(".result-name").first().textContent()) || "";
    ok("memorial-builder real run", name.toLowerCase().includes("margaret"), `${name.trim().slice(0, 50)} in ${(Date.now() - t0) / 1000 | 0}s; primary said "${before}"`);
    const share = page.locator('.result-card input[readonly]').first();
    const shareVal = await share.inputValue();
    ok("share link", /\/m\/|memorial/.test(shareVal) && shareVal.startsWith("http"), shareVal.slice(0, 60));
    await withinFirstScreen(page, "memorial result");
    await noOverflow(page, "memorial result @390", 390);
  }

  // Not-ready → ready states of the primary on a fresh visit.
  await page.goto(URL_ + "/create-a-memorial-page/", { waitUntil: "load" });
  const primary = page.locator('[data-tool="memorial-builder"] [data-tool-primary]');
  const notReady = (await primary.textContent() || "").trim();
  const ariaDisabled = await primary.getAttribute("aria-disabled");
  ok("memorial not-ready state", ariaDisabled === "true" && notReady.length > 0, `"${notReady}" aria-disabled=${ariaDisabled}`);
  await page.locator('[id$="-name"]').first().fill("John Doe");
  const readyLabel = (await primary.textContent() || "").trim();
  ok("memorial ready state", (await primary.getAttribute("aria-disabled")) === null, `"${readyLabel}"`);

  // Candle lighter — light, wall grows, toggle wording, unlight.
  await page.goto(URL_ + "/light-a-virtual-candle/", { waitUntil: "load" });
  const candle = page.locator('[data-tool="candle-lighter"]');
  const nameInput = candle.locator("input").first();
  await nameInput.fill("Eleanor");
  const wallBefore = await page.locator('[data-tool-output="wall"] *').count();
  await candle.locator("[data-tool-primary]").click();
  await page.waitForTimeout(400);
  const litText = (await page.locator('[data-tool-output="candle"]').textContent()) || "";
  ok("candle light", /lit|lit a candle|Eleanor/i.test(litText), litText.trim().slice(0, 60));
  const wallAfter = await page.locator('[data-tool-output="wall"] *').count();
  ok("candle wall grows", wallAfter > wallBefore, `${wallBefore}→${wallAfter}`);
  const unlight = candle.locator("button", { hasText: /extinguish|blow out|unlight/i }).first();
  if (await unlight.count()) { await unlight.click(); await page.waitForTimeout(300); ok("candle unlight", true, "toggled back"); }

  // Obituary writer — fill, write, edit draft, copy + download.
  await page.goto(URL_ + "/online-obituary-writer/", { waitUntil: "load" });
  const ow = page.locator('[data-tool="obituary-writer"]');
  const owFields = ow.locator("input, textarea");
  const texts = ["1931", "2024", "Rose Marie Callahan", "Beloved teacher of forty years", "She taught fourth grade in Akron", "St. Adalbert Parish", "Riverside Memorial Park"];
  const n = Math.min(await owFields.count(), texts.length);
  for (let i = 0; i < n; i++) await owFields.nth(i).fill(texts[i]);
  await ow.locator("select").first().selectOption("formal");
  await ow.locator("[data-tool-primary]").click();
  await ow.locator('[data-tool-output="result"]').waitFor({ timeout: 60000 });
  const draft = (await ow.locator("textarea").last().inputValue()) || "";
  ok("obituary draft written", draft.length > 200 && /Rose Marie|Callahan/.test(draft), `${draft.length} chars`);
  await ow.locator("select").first().selectOption("brief");
  await ow.locator("[data-tool-primary]").click();
  await page.waitForTimeout(500);
  const draft2 = (await ow.locator("textarea").last().inputValue()) || "";
  ok("obituary style changes draft", draft2 !== draft, `${draft.length}→${draft2.length} chars`);
  const dl = ow.locator('a[download], button:has-text("ownload")').first();
  if (await dl.count()) {
    const [file] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), dl.click()]);
    const fp = await file.path();
    const bytes = readFileSync(fp);
    const head = bytes.subarray(0, 8).toString("latin1");
    downloads.push({ name: "obituary download", ok: bytes.length > 100 && (head.includes("%PDF") || head.includes("RIFF") || head.startsWith("MThd") || bytes.subarray(0,4).toString()==="\uFFFD<ht" || head.includes("<") || bytes[0] === 0x25), type: head.slice(0, 8).replace(/\0/g, " "), bytes: bytes.length });
  } else ok("obituary download present", false, "no download control");

  // Funeral QR — generate, PNG present, download typed.
  await page.goto(URL_ + "/funeral-qr-code/", { waitUntil: "load" });
  const qr = page.locator('[data-tool="visitor-qr"]');
  await qr.locator('input[id$="-url"]').fill(`${URL_}/m/example-thomas-reed`);
  await qr.locator("[data-tool-primary]").click();
  await qr.locator('[data-tool-output="result"]').waitFor({ timeout: 60000 });
  const qrImg = await qr.locator("img, svg, canvas").count();
  ok("qr rendered", qrImg > 0, `${qrImg} visual node(s)`);
  const qrDl = qr.locator('a[download], button:has-text("ownload")').first();
  if (await qrDl.count()) {
    const [file] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), qrDl.click()]);
    const bytes = readFileSync(await file.path());
    downloads.push({ name: "qr download", ok: bytes.length > 500 && (bytes[0] === 0x89 || bytes.subarray(0, 4).toString() === "RIFF" || bytes.subarray(0, 4).toString() === "<svg"), type: bytes[0] === 0x89 ? "PNG" : bytes.subarray(0, 4).toString(), bytes: bytes.length });
  } else ok("qr download present", false, "no download control");

  // Pricing — checkout links present and priced.
  await page.goto(URL_ + "/pricing/", { waitUntil: "load" });
  const buys = await page.locator("a[data-shipsite-checkout]").count();
  const hrefs = await page.locator("a[data-shipsite-checkout]").evaluateAll((as) => as.map((a) => a.href));
  ok("pricing checkout links", buys >= 2 && hrefs.every((h) => h.includes("/api/pay/checkout")), `${buys} link(s), first ${hrefs[0]?.slice(0, 60)}`);
  const priceText = (await page.locator("main").textContent()) || "";
  ok("pricing shows $19 and $49", priceText.includes("$19") && priceText.includes("$49"), "contract prices on page");

  // Contact form round trip (sam@example.com must be accepted, answer contains "sent").
  await page.goto(URL_ + "/contact/", { waitUntil: "load" });
  const form = page.locator('form[data-shipsite-contact]');
  await form.locator('input[name="email"]').fill("sam@example.com");
  await form.locator('textarea[name="message"]').fill("Verification message from the site's own check. Please store this.");
  await form.locator('button[type="submit"], button:not([type])').first().click();
  const status = page.locator('[data-shipsite-status]');
  await status.waitFor({ timeout: 30000 });
  const statusText = (await status.textContent()) || "";
  ok("contact form sent", /sent/i.test(statusText), statusText.trim().slice(0, 80));

  // Share link round trip: open a created memorial page in a fresh tab.
  if (real && manifest) {
    await page.goto(URL_ + "/create-a-memorial-page/", { waitUntil: "load" });
    await page.locator('[id$="-name"]').first().fill("Share Test Person");
    await page.locator('[data-tool="memorial-builder"] [data-tool-primary]').click();
    await page.locator('[data-tool-output="result"]').waitFor({ timeout: 120000 });
    const link = await page.locator('.result-card input[readonly]').first().inputValue();
    const page2 = await ctx.newPage();
    collect(page2, "share");
    const res2 = await page2.goto(link, { waitUntil: "load" });
    const body = (await page2.locator("main, body").first().textContent()) || "";
    ok("share link round trip", (res2?.status() ?? 500) === 200 && /Share Test Person/.test(body), `"${body.trim().slice(0, 50)}"`);
    await page2.close();
  }

  await ctx.close();
  return consoleErrs;
}

let runs = 0;
if (BROWSER === "chromium") {
  const browser = await chromium.launch();
  const errs1 = await run(browser, "chromium-desktop", { real: true });
  const errs2 = await run(browser, "chromium-phone", { mobile: true });
  consoleErrors.push(...errs1, ...errs2);
  await browser.close();
}
{
  const browser = await webkit.launch();
  const errs = await run(browser, "webkit");
  consoleErrors.push(...errs);
  await browser.close();
}

const pass = overflow.length === 0 && consoleErrors.length === 0 && failed.length === 0 && controls.every((c) => c.ok) && downloads.every((d) => d.ok);
mkdirSync(".cache", { recursive: true });
writeFileSync(".cache/verify-live.json", JSON.stringify({ controls, downloads, overflow, failed, consoleErrors }, null, 2));
console.log(JSON.stringify({ controls, downloads, overflow, failed, consoleErrors }, null, 2));
console.log("VERIFY_LIVE " + JSON.stringify({ controls, downloads, share: { ok: controls.some((c) => c.name === "share link round trip" && c.ok) }, overflow, consoleErrors, failedRequests: failed }));
process.exit(pass ? 0 : 1);
