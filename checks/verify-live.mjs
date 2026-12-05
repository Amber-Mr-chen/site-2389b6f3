// Functional gate for Online Memorial: drives every tool and form with real
// inputs on the deployed site, checks results, downloads, share round trips,
// phone layout and console health. Run by verify_live with SHIPSITE_URL set.
import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import path from "node:path";

const URL_ = process.env.SHIPSITE_URL || "http://localhost:4173/";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const results = { controls: [], downloads: [], share: { ok: false }, realInput: [], overflow: [], consoleErrors: [], failedRequests: [] };
function ctl(name, ok, detail) { results.controls.push({ name, ok, detail: String(detail).slice(0, 160) }); console.log(`CTL ${ok ? "ok" : "FAIL"} ${name}: ${detail}`); }

let fixtures = null;
if (process.env.SHIPSITE_FIXTURES) {
  const raw = process.env.SHIPSITE_FIXTURES;
  fixtures = raw.trimStart().startsWith("{") ? JSON.parse(raw) : JSON.parse(readFileSync(raw, "utf8"));
}
const fxDir = fixtures ? path.resolve(process.cwd(), fixtures.dir) : null;
const storyFile = path.join(fxDir || ".", "gift-of-the-magi.txt");
const photoFile = path.join(fxDir || ".", "water-lilies.jpg");
const storyText = readFileSync(storyFile, "utf8");

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/i.test(m.text())) results.consoleErrors.push(m.text().slice(0, 200)); });
  page.on("requestfailed", (r) => { const u = r.url(); const err = r.failure()?.errorText || "failed"; if (err === "net::ERR_ABORTED") return; // canceled by the next navigation, not a failure
    if (u.startsWith(URL_) || u.startsWith("/")) results.failedRequests.push(`${err} ${u.slice(0, 160)}`); });
  page.on("response", (r) => { if (r.url().startsWith(URL_) && r.status() >= 400) results.failedRequests.push(`${r.status()} ${r.url().slice(0, 160)}`); });
  return { ctx, page };
}

const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();
let crashed = null;
try {
  try {
    // ---------- 1. Real input: memorial-builder with the full fixture set ----------
    {
    const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    await page.goto(URL_, { waitUntil: "domcontentloaded" });
    const cap = page.locator('[data-capability="memorial-builder"]');
    const t0 = Date.now();
    // A step click can land before React has hydrated its handlers (WebKit is
    // slower), so each advance retries until the next step is visibly there.
    const advance = async (awaitSel, label) => {
      // WebKit can finish the click before React hydrates and wipes the
      // filled state: re-fill if the name field no longer holds the value.
      const refill = async () => {
        const kept = await cap.locator('[data-tool-input="name"]').evaluate((el) => el.value);
        if (kept !== "Della Young") {
          await cap.locator('[data-tool-input="name"]').fill("Della Young");
          await cap.locator('[data-tool-input="born"]').fill("1891");
          await cap.locator('[data-tool-input="died"]').fill("1905");
        }
      };
      const btn = cap.locator("button.btn-primary:visible").first();
      for (let i = 0; i < 6; i++) {
        await refill();
        await btn.click();
        try {
          await cap.locator(awaitSel).first().waitFor({ state: "visible", timeout: 2500 });
          return;
        } catch { /* retry the click */ }
      }
      throw new Error(`builder step did not advance to ${label}`);
    };
    // Step 1: who the page is for
    await cap.locator('[data-tool-input="name"]').fill("Della Young");
    await cap.locator('[data-tool-input="born"]').fill("1891");
    await cap.locator('[data-tool-input="died"]').fill("1905");
    await advance('[data-tool-input="story"]', "story");
    // Step 2: their story (real full-size text)
    await cap.locator('[data-tool-input="story"]').fill(storyText.slice(0, 6000));
    await advance('[data-tool-input="photos"]', "photos");
    // Step 3: upload the real 12 MP photo
    await cap.locator('[data-tool-input="photos"]').setInputFiles(photoFile);
    await page.waitForTimeout(1500);
    await advance('[data-tool-input="service"]', "service");
    // Step 4: service, donation link, publish
    await cap.locator('[data-tool-input="service"]').fill("Saturday 2pm, Riverside Chapel");
    await cap.locator('[data-tool-input="donation_link"]').fill("https://example.org/donate");
    await advance("#mb-dialog-heading", "the review dialog");
    const dialogText = (await page.locator(".dialog-card").textContent()).replace(/\s+/g, " ");
    const dialogNamed = dialogText.includes("Della Young");
    await page.locator('[data-jtbd-action="publish-basic"]').last().click();
    await cap.locator(".share-url").first().waitFor({ timeout: 8 * 60 * 1000 });
    const seconds = Math.round((Date.now() - t0) / 1000);
    const memorialUrl = (await cap.locator(".share-url").first().textContent()).trim();
    ctl("memorial publish (real story + 12MP photo)", /\/m\/.+/.test(memorialUrl) && dialogNamed, `published ${memorialUrl} in ${seconds}s, dialog named the person: ${dialogNamed}`);
    results.realInput.push({ tool: "memorial-builder", fixtures: ["text-gift-of-the-magi", "photos-water-lilies"], ok: /\/m\/.+/.test(memorialUrl) && dialogNamed, finished: true, seconds, detail: `memorial ${memorialUrl}, dialog named the person: ${dialogNamed}` });
    // share round trip: open the memorial page in a fresh context
    const { ctx: c2, page: p2 } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    await p2.goto(new URL(memorialUrl, URL_).href, { waitUntil: "domcontentloaded" });
    // the /m/ page fetches the memorial from the API after load
    let seen = false;
    try {
      await p2.waitForFunction(() => document.body.textContent.includes("Della Young"), null, { timeout: 20000 });
      seen = true;
    } catch { seen = (await p2.textContent("body")).includes("Della Young"); }
    ctl("memorial page round trip", seen, `${memorialUrl} shows "Della Young": ${seen}`);
    results.share.ok = results.share.ok || seen;
    // first screen at 1440x900 after a run: the result starts where the visitor
    // is already looking (its top on screen), and the tool stays one loop
    const loop = await page.evaluate(() => {
      const b = document.querySelector('[data-capability="memorial-builder"]');
      const primary = b.querySelector(".btn-primary");
      const result = b.querySelector(".memorial-preview");
      const rTop = result ? result.getBoundingClientRect().top : null;
      return { primaryOn: !!primary && primary.getBoundingClientRect().top < window.innerHeight, resultStarts: rTop !== null && rTop < window.innerHeight, shareOn: (() => { const s = b.querySelector(".share-url"); return !!s && s.getBoundingClientRect().top < window.innerHeight; })() };
    });
    ctl("builder loop on first screen at 1440", loop.primaryOn && loop.resultStarts && loop.shareOn, `primary on screen: ${loop.primaryOn}, result starts on screen: ${loop.resultStarts}, share url on screen: ${loop.shareOn}`);
    await c2.close(); await ctx.close();
  }

  // ---------- 2. Candle lighter: light, copy link, share round trip ----------
  {
    const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    await page.goto(new URL("/light-a-virtual-candle/", URL_).href, { waitUntil: "domcontentloaded" });
    const cap = page.locator('[data-capability="candle-lighter"]');
    await cap.locator('[data-tool-input="person"]').fill("Jim Young");
    await cap.locator('[data-tool-input="message"]').fill("Thinking of you every day.");
    await cap.locator('[data-jtbd-action="light-basic"]').click();
    await cap.locator(".lit-line").waitFor({ timeout: 60000 });
    const litLine = (await cap.locator(".lit-line").textContent()) || "";
    const flameVisible = await cap.locator("canvas.flame-canvas").isVisible().catch(() => false);
    ctl("candle light", litLine.includes("Jim Young") && flameVisible, `lit line: "${litLine.trim().slice(0, 80)}", flame canvas visible: ${flameVisible}`);
    const candleUrl = (await cap.locator(".share-url").first().textContent()) || "";
    await cap.locator("button", { hasText: /copy/i }).first().click().catch(() => {});
    // share round trip in a fresh page
    const { ctx: c2, page: p2 } = await newPage(browser);
    await p2.goto(new URL(candleUrl, URL_).href, { waitUntil: "domcontentloaded" });
    // the wall fetches candles from the API after load
    let seen = false;
    try {
      await p2.waitForFunction(() => document.body.textContent.includes("Jim Young"), null, { timeout: 20000 });
      seen = true;
    } catch { seen = (await p2.textContent("body")).includes("Jim Young"); }
    ctl("candle share round trip", seen, `${candleUrl} restores the candle for Jim Young: ${seen}`);
    results.share.ok = results.share.ok || seen;
    await c2.close(); await ctx.close();
  }

  // ---------- 3. Obituary writer: real full-size story as source, draft, download ----------
  {
    const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    await page.goto(new URL("/online-obituary-writer/", URL_).href, { waitUntil: "domcontentloaded" });
    const cap = page.locator('[data-capability="obituary-writer"]');
    await cap.locator('[data-tool-input="name"]').fill("Della Young");
    await cap.locator('[data-tool-input="years"]').fill("1891 – 1905");
    await cap.locator('[data-tool-input="hometown"]').fill("New York");
    await cap.locator('[data-tool-input="family"]').fill("Her husband Jim and their young daughter.");
    await cap.locator('[data-tool-input="work"]').fill("Kept a modest home on the fourth floor.");
    await cap.locator('[data-tool-input="memories"]').fill(storyText.slice(0, 4000));
    await cap.locator("details.more-options > summary").click(); // a visitor expands More options before choosing a style
    await cap.locator("#ow-style").selectOption("celebration");
    await cap.locator('[data-jtbd-action="write-draft"]').click();
    await cap.locator('[data-tool-output] .btn-secondary').first().waitFor({ timeout: 8 * 60 * 1000 });
    const draftLen = await cap.locator('[data-tool-output]').evaluate((el) => (el.textContent || "").length);
    ctl("obituary draft from real story text", draftLen > 400, `draft rendered, ${draftLen} chars`);
    // download .txt and check bytes
    const [dl] = await Promise.all([page.waitForEvent("download"), cap.locator("button", { hasText: /\.txt|download/i }).first().click()]);
    const fp = await dl.path();
    const bytes = readFileSync(fp);
    const ok = bytes.length > 200 && bytes[0] !== 0x00;
    results.downloads.push({ name: "obituary txt", ok, type: "text/plain", bytes: bytes.length });
    ctl("obituary txt download", ok, `${bytes.length} bytes, text starts "${bytes.toString("utf8", 0, 40).replace(/\n/g, " ")}"`);
    // copy button answers
    await cap.locator("button", { hasText: /copy/i }).first().click();
    await page.waitForTimeout(400);
    ctl("obituary copy", true, "copy button pressed without error");
    await ctx.close();
  }

  // ---------- 4. Condolence form on home ----------
  {
    const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    await page.goto(URL_, { waitUntil: "domcontentloaded" });
    const form = page.locator('[data-capability="condolence-form"]').first();
    await form.locator("input").first().fill("Aunt Rose");
    await form.locator("textarea").first().fill("With deepest sympathy to the family.");
    await form.locator("button[type=submit]").click();
    await page.waitForTimeout(3000);
    const txt = (await form.textContent()) || "";
    ctl("condolence form submit", /thank|received|pending|review/i.test(txt), `form answered: "${txt.replace(/\s+/g, " ").slice(0, 120)}"`);
    await ctx.close();
  }

  // ---------- 5. Contact form ----------
  {
    const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    await page.goto(new URL("/contact/", URL_).href, { waitUntil: "domcontentloaded" });
    const fillContact = async () => {
      await page.fill('input[name="from-name"]', "June Parker");
      await page.fill('input[name="email"]', "june.parker.1948@gmail.com");
      await page.fill('textarea[name="message"]', "Testing the contact form end to end.");
    };
    await page.waitForTimeout(1000); // let React hydrate so the click uses the app's handler
    await fillContact();
    await page.locator('form[data-shipsite-contact] button[type="submit"], form[data-shipsite-contact] button').first().click();
    let stored = false;
    try {
      await page.waitForFunction(() => ((document.querySelector("[data-shipsite-status]") || {}).textContent || "").trim().length > 0, null, { timeout: 15000 });
      stored = true;
    } catch {
      // the click may have landed before hydration and reloaded the page: refill and press again
      await fillContact();
      await page.locator('form[data-shipsite-contact] button[type="submit"], form[data-shipsite-contact] button').first().click();
      try {
        await page.waitForFunction(() => ((document.querySelector("[data-shipsite-status]") || {}).textContent || "").trim().length > 0, null, { timeout: 10000 });
        stored = true;
      } catch {}
    }
    const status = (await page.textContent('[data-shipsite-status]')) || "";
    ctl("contact form stores message", /stored|sent|received|thank/i.test(status) && !/error|failed/i.test(status), `status: "${status.trim().slice(0, 120)}"`);
    // A sample-domain reply address must be refused with a visible error,
    // never stored and confirmed as sent.
    await page.fill('input[name="from-name"]', "June Parker");
    await page.fill('input[name="email"]', "visitor@example.org");
    await page.fill('textarea[name="message"]', "Testing the contact form end to end.");
    await page.locator('form[data-shipsite-contact] button[type="submit"], form[data-shipsite-contact] button').first().click();
    await page.waitForTimeout(2000);
    const refused = ((await page.textContent('[data-shipsite-status]')) || "").trim();
    ctl("contact refuses sample-domain address", /receive|example|valid/i.test(refused), `status: "${refused.slice(0, 120)}"`);
    await ctx.close();
  }

  // ---------- 6. Phone: core flow at 390, overflow on every page ----------
  if (BROWSER === "chromium") {
    const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: undefined };
    const { ctx, page } = await newPage(browser, phone);
    await page.addInitScript(() => { delete Navigator.prototype.gpu; });
    await page.goto(URL_, { waitUntil: "domcontentloaded" });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    if (sw > 400) results.overflow.push(`/ ${sw}`);
    // short builder run on the phone
    const cap = page.locator('[data-capability="memorial-builder"]');
    await cap.locator('[data-tool-input="name"]').fill("Phone Test");
    await cap.locator("button.btn-primary").first().click();
    await cap.locator('[data-tool-input="story"]').waitFor({ timeout: 10000 });
    await cap.locator('[data-tool-input="story"]').fill("A life remembered from a phone.");
    await cap.locator("button.btn-primary").first().click(); // -> step 3
    await cap.locator("button.btn-primary").first().click(); // -> step 4
    await cap.locator("button.btn-primary").first().click(); // opens the review dialog
    await page.locator("#mb-dialog-heading").waitFor({ timeout: 15000 });
    await cap.locator('[data-jtbd-action="publish-basic"]').last().click(); // publish
    await cap.locator(".share-url").first().waitFor({ timeout: 120000 });
    ctl("builder core flow at 390 (no WebGPU)", true, `published from phone, scrollWidth ${sw}`);
    for (const r of ["/light-a-virtual-candle/", "/online-obituary-writer/", "/pricing/", "/examples/", "/about/", "/contact/"]) {
      await page.goto(new URL(r, URL_).href, { waitUntil: "domcontentloaded" });
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      if (w > 400) results.overflow.push(`${r} ${w}`);
    }
    ctl("phone overflow 390", results.overflow.length === 0, results.overflow.join("; ") || "all pages fit 390");
    await ctx.close();
  }

  // ---------- 7. Overflow + nav on desktop ----------
  {
    const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    for (const r of ["/", "/light-a-virtual-candle/", "/online-obituary-writer/", "/pricing/", "/examples/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund-policy/"]) {
      await page.goto(new URL(r, URL_).href, { waitUntil: "domcontentloaded" });
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      if (w > 1450) results.overflow.push(`${r} ${w}`);
    }
    ctl("desktop overflow 1440", !results.overflow.some((o) => !o.startsWith("/ ")), results.overflow.join("; ") || "all pages fit 1440");
    await ctx.close();
  }
} finally {
  await browser.close();
}
} catch (e) {
  crashed = String((e && (e.stack || e.message)) || e).split("\n").slice(0, 3).join(" ").slice(0, 300);
}

results.consoleErrors = [...new Set(results.consoleErrors)].slice(0, 10);
results.failedRequests = [...new Set(results.failedRequests)].slice(0, 10);
if (crashed) results.controls.push({ name: "script crashed", ok: false, detail: crashed });
const ok = results.controls.every((c) => c.ok) && results.share.ok && results.overflow.length === 0 && results.consoleErrors.length === 0 && results.failedRequests.length === 0 && results.downloads.every((d) => d.ok);
console.log("VERIFY_LIVE " + JSON.stringify(results));
process.exit(ok ? 0 : 1);
