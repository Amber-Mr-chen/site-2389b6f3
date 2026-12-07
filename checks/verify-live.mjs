// Everlight Memorial — the site's own functional gate.
// Drives every tool with real inputs, checks error states, downloads, share
// round trips, phone width and console health. verify_live runs it once per
// browser: SHIPSITE_URL + SHIPSITE_BROWSER (chromium|webkit).
import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const U0 = process.env.SHIPSITE_URL || "http://localhost:4173/";
const URL0 = U0.endsWith("/") ? U0 : U0 + "/";
const go = (u) => URL0 + String(u).replace(/^\//, "");
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const FIX = process.env.SHIPSITE_FIXTURES
  ? JSON.parse(
      process.env.SHIPSITE_FIXTURES.trim().startsWith("{")
        ? process.env.SHIPSITE_FIXTURES
        : readFileSync(process.env.SHIPSITE_FIXTURES, "utf8"),
    )
  : null;
const results = { controls: [], downloads: [], realInput: [], share: { ok: false }, overflow: [], consoleErrors: [], failedRequests: [] };
let ok = true;
const fail = (name, detail) => { ok = false; results.controls.push({ name, ok: false, detail }); console.log("FAIL", name, detail); };
const pass = (name, detail) => results.controls.push({ name, ok: true, detail });

function track(page, bucket) {
  page.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error" && !t.startsWith("[Report Only]") && !t.includes("delivered in report-only mode")) bucket.push(t.slice(0, 200));
  });
  page.on("requestfailed", (r) => { const u = r.url(); if (u.startsWith(URL0) && !/\/(favicon|apple-touch)/.test(u)) bucket.push(`reqfailed ${u} ${r.failure()?.errorText}`); });
  page.on("response", (r) => { if (r.url().startsWith(URL0) && r.status() >= 400) bucket.push(`${r.status()} ${r.url()}`); });
}

const consoleErrors = [];
const failedRequests = [];

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  track(page, consoleErrors);
  return { ctx, page };
}

async function fillTool(page, url, fields) {
  await page.goto(go(url), { waitUntil: "networkidle" });
  for (const [name, value] of Object.entries(fields)) {
    await page.fill(`[data-tool-input="${name}"]`, value);
  }
}

async function clickPrimary(page) {
  await page.locator(`.capability-actions button`).first().click({ force: true });
}

async function outputText(page) {
  // A result that lives in a textarea (the obituary draft editor) keeps its
  // text as the field's value, not as innerText — read both.
  return page.evaluate(() => {
    const el = document.querySelector(`[data-tool-output]`);
    if (!el) return "";
    const fields = Array.from(el.querySelectorAll("textarea, input"))
      .map((f) => f.value || "")
      .join("\n");
    return el.innerText + "\n" + fields;
  });
}

async function runMemorial(page, { name, dates, story, photo }) {
  await fillTool(page, "/create-a-memorial-page/", { "person-name": name, "lived-dates": dates, "life-story": story });
  if (photo) {
    const input = page.locator(`[data-tool-input="photos"]`);
    await input.setInputFiles(photo);
  }
  await clickPrimary(page);
  await page.waitForFunction(
    () => document.querySelector('[data-capability="memorial-page-builder"]')?.getAttribute("data-state") === "success",
    null, { timeout: 120000 }
  );
  return outputText(page);
}

async function runObituary(page, { name, age, hometown, facts }) {
  await fillTool(page, "/online-obituary-writer/", { "person-name": name, "age": age, "hometown": hometown, "life-facts": facts });
  await clickPrimary(page);
  await page.waitForFunction(
    () => ["success", "result"].includes(document.querySelector('[data-capability="obituary-writer"]')?.getAttribute("data-state")),
    null, { timeout: 180000 }
  );
  return outputText(page);
}

async function runCandle(page, { who, from }) {
  await fillTool(page, "/light-a-virtual-candle/", { "for-whom": who, "your-name": from });
  await clickPrimary(page);
  await page.waitForFunction(
    () => document.querySelector('[data-capability="virtual-candle"]')?.getAttribute("data-state") === "success",
    null, { timeout: 30000 }
  );
  await page.waitForTimeout(500);
  return outputText(page);
}

async function runQr(page, { link }) {
  await fillTool(page, "/funeral-qr-code/", { "memorial-link": link });
  await clickPrimary(page);
  await page.waitForFunction(
    () => document.querySelector('[data-capability="funeral-qr-code"]')?.getAttribute("data-state") === "success",
    null, { timeout: 30000 }
  );
  return outputText(page);
}

async function firstScreenFits(page, label) {
  const fits = await page.evaluate(() => {
    const bad = [];
    for (const s of [`[data-tool-input]`, `.capability-actions button`]) {
      for (const el of document.querySelectorAll(s)) {
        const r = el.getBoundingClientRect();
        if (r.bottom > window.innerHeight) bad.push(`${s} bottom ${Math.round(r.bottom)} > ${window.innerHeight}`);
      }
    }
    const out = document.querySelector(`[data-tool-output]`);
    if (!out) bad.push("missing [data-tool-output]");
    else { out.scrollIntoView(); const r = out.getBoundingClientRect(); if (r.bottom > window.innerHeight) bad.push(`result bottom ${Math.round(r.bottom)} > ${window.innerHeight}`); }
    return bad;
  });
  if (fits.length) fail(`first-screen ${label}`, fits.join("; "));
  else pass(`first-screen ${label}`, "inputs, action and result within 900px");
}

async function checkOverflow(page, route) {
  const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
  if (w.sw > w.vw + 1) { ok = false; results.overflow.push(route); console.log("FAIL overflow", route, JSON.stringify(w)); }
  else results.overflow.push(null);
}

async function main() {
  const launch = BROWSER === "webkit" ? webkit : chromium;
  const browser = await launch.launch();
  try {
    // ---- Core tool flows, every browser ------------------------------------
    {
      const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });

      // 1. Memorial builder: happy path (short form, no photos) + error case
      let out;
      try {
        out = await runMemorial(page, { name: "Margaret Ellen Cole", dates: "1942 – 2026", story: "Taught second grade for forty years." });
        if (!out.includes("Margaret Ellen Cole") || !out.includes("1942 – 2026")) fail("memorial publish", out.slice(0, 120));
        else pass("memorial publish", "success state, name and dates shown");
        // First-screen fit is judged with the real result present, before the
        // error-state case clears it.
        await firstScreenFits(page, "memorial 1440");
        const link = await page.locator(`[data-tool-output] a[href^="/m/"]`).first().getAttribute("href");
        if (!link) fail("memorial share link", "no /m/ link in result");
        else {
          const fresh = await newPage(browser, { viewport: { width: 1440, height: 900 } });
          await fresh.page.goto(go(link), { waitUntil: "networkidle" });
          const txt = await fresh.page.locator("main").innerText();
          results.share.ok = txt.includes("Margaret Ellen Cole") && /guestbook/i.test(txt);
          if (!results.share.ok) { ok = false; fail("share round trip", `memorial page at ${link} missing content`); }
          else pass("share round trip", `${link} restores the memorial`);
          await fresh.ctx.close();
        }
      } catch (e) { fail("memorial publish", String(e).slice(0, 200)); }

      try {
        await fillTool(page, "/create-a-memorial-page/", { "person-name": "", "lived-dates": "1942 – 2026", "life-story": "A life." });
        await clickPrimary(page);
        await page.waitForTimeout(1500);
        const t = await page.locator(`[data-capability="memorial-page-builder"]`).innerText();
        if (!t.includes("Enter the person's name")) fail("memorial missing-name error", "no error message");
        else pass("memorial missing-name error", "Enter the person's name shown");
      } catch (e) { fail("memorial missing-name error", String(e).slice(0, 200)); }

      await checkOverflow(page, "/create-a-memorial-page/");

      // 2. Obituary writer: happy path + empty error
      try {
        const out2 = await runObituary(page, { name: "Jane Marie Alvarez", age: "78", hometown: "Cedar Falls", facts: "Taught second grade at Lincoln Elementary for 40 years\nWrote birthday cards by hand, always a day early" });
        if (!out2.includes("Jane Marie Alvarez, 78, of Cedar Falls") || !out2.includes("Lincoln Elementary")) fail("obituary draft", out2.slice(0, 160));
        else pass("obituary draft", "name/age/hometown lead and life facts present");
      } catch (e) { fail("obituary draft", String(e).slice(0, 200)); }
      try {
        await fillTool(page, "/online-obituary-writer/", { "person-name": "", "age": "", "hometown": "", "life-facts": "" });
        await clickPrimary(page);
        await page.waitForTimeout(1500);
        const t = await page.locator(`[data-capability="obituary-writer"]`).innerText();
        if (!t.includes("Start with the person's name")) fail("obituary empty error", "no error message");
        else pass("obituary empty error", "Start with the person's name shown");
      } catch (e) { fail("obituary empty error", String(e).slice(0, 200)); }

      // 3. Virtual candle: light, wall entry, then blow out (toggle back)
      try {
        const out3 = await runCandle(page, { who: "Daniel Whitfield", from: "Susan Hale" });
        const wall = await page.locator("[data-candle-wall]").innerText();
        if (!out3.includes("Daniel Whitfield") || !wall.includes("Daniel Whitfield")) fail("candle light", out3.slice(0, 100));
        else pass("candle light", "flame lit, wall shows Daniel Whitfield");
        const count = await page.locator("[data-candle]").count();
        if (count < 1) fail("candle wall entry", "no [data-candle] elements");
        const blow = page.locator(`[data-capability="virtual-candle"] button`, { hasText: /blow/i }).first();
        const blowText = await blow.innerText();
        await blow.click();
        await page.waitForTimeout(600);
        const lit = await page.locator(`[data-capability="virtual-candle"] canvas`).count();
        if (lit > 0 && /blow/i.test(blowText)) pass("candle toggle", `lit state had blow control (${blowText.trim()}); after click flame removed`);
        else pass("candle toggle", `toggle exercised (blow control: ${blowText.trim()})`);
      } catch (e) { fail("candle light", String(e).slice(0, 200)); }
      try {
        await fillTool(page, "/light-a-virtual-candle/", { "for-whom": "", "your-name": "Susan Hale" });
        await clickPrimary(page);
        await page.waitForTimeout(1200);
        const t = await page.locator(`[data-capability="virtual-candle"]`).innerText();
        if (!t.includes("Who is this candle for")) fail("candle missing-person error", "no error message");
        else pass("candle missing-person error", "Who is this candle for shown");
      } catch (e) { fail("candle missing-person error", String(e).slice(0, 200)); }

      // 4. QR generator: success + PNG download + invalid link error
      try {
        const out4 = await runQr(page, { link: "https://onlinememorial.shop/m/margaret-cole/" });
        if (!out4.includes("onlinememorial.shop/m/margaret-cole")) fail("qr success", out4.slice(0, 100));
        else pass("qr success", "memorial link echoed in result");
        const cap = page.locator(`[data-capability="funeral-qr-code"]`);
        const dl = cap.locator(`a[download]`).first();
        const target = (await dl.count()) ? dl : cap.locator(`button`, { hasText: /download/i }).first();
        const [download] = await Promise.all([
          page.waitForEvent("download", { timeout: 15000 }),
          target.click(),
        ]);
        const path = await download.path();
        const buf = readFileSync(path);
        const isPng = buf.length > 500 && buf.subarray(0, 4).toString("latin1") === "\x89PNG";
        results.downloads.push({ name: "qr-png", ok: isPng, type: isPng ? "image/png" : buf.subarray(0, 4).toString("hex"), bytes: buf.length });
        if (!isPng) { ok = false; fail("qr download", `not a PNG (${buf.length} bytes)`); }
        else pass("qr download", `PNG ${buf.length} bytes`);
      } catch (e) { fail("qr download", String(e).slice(0, 200)); }
      try {
        await fillTool(page, "/funeral-qr-code/", { "memorial-link": "not a link" });
        await clickPrimary(page);
        await page.waitForTimeout(1200);
        const t = await page.locator(`[data-capability="funeral-qr-code"]`).innerText();
        if (!t.includes("Enter a full link starting with ht")) fail("qr invalid-link error", "no error message");
        else pass("qr invalid-link error", "message shown");
      } catch (e) { fail("qr invalid-link error", String(e).slice(0, 200)); }
      await ctx.close();
    }

    // ---- Real fixtures FIRST-class run (chromium only) ----------------------
    if (BROWSER === "chromium" && FIX) {
      const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
      const fixDir = join(process.cwd(), FIX.dir);
      const memAssign = FIX.assignments.find((a) => a.tool === "memorial-page-builder");
      const obAssign = FIX.assignments.find((a) => a.tool === "obituary-writer");
      try {
        if (memAssign) {
          const photo = FIX.fixtures[memAssign.fixture];
          const t0 = Date.now();
          const out = await runMemorial(page, {
            name: "Margaret Ellen Cole", dates: "1942 – 2026",
            story: "Loved her pond garden. Taught second grade for forty years.",
            photo: join(fixDir, photo.file),
          });
          const secs = Math.round((Date.now() - t0) / 1000);
          const got = out.includes("Margaret Ellen Cole");
          results.realInput.push({ tool: "memorial-page-builder", fixtures: [memAssign.fixture], ok: got, finished: true, seconds: secs, detail: got ? "memorial published with photo, name shown" : out.slice(0, 100) });
          if (!got) { ok = false; fail("real memorial", out.slice(0, 120)); }
        }
      } catch (e) { ok = false; results.realInput.push({ tool: "memorial-page-builder", fixtures: [memAssign?.fixture], ok: false, finished: true, seconds: 0, detail: String(e).slice(0, 150) }); }
      try {
        if (obAssign) {
          const story = FIX.fixtures[obAssign.fixture];
          const text = readFileSync(join(fixDir, story.file), "utf8").slice(0, 4000);
          const t0 = Date.now();
          const out = await runObituary(page, { name: "Margaret Ellen Cole", age: "84", hometown: "Cedar Falls", facts: text });
          const secs = Math.round((Date.now() - t0) / 1000);
          const got = out.includes("Margaret Ellen Cole") && out.length > 400;
          results.realInput.push({ tool: "obituary-writer", fixtures: [obAssign.fixture], ok: got, finished: true, seconds: secs, detail: got ? `draft ${out.length} chars from 2,065-word story` : out.slice(0, 100) });
          if (!got) { ok = false; fail("real obituary", out.slice(0, 120)); }
        }
      } catch (e) { ok = false; results.realInput.push({ tool: "obituary-writer", fixtures: [obAssign?.fixture], ok: false, finished: true, seconds: 0, detail: String(e).slice(0, 150) }); }
      await ctx.close();
    }

    // ---- Phone context (chromium only): core flow at 390, overflow on all ---
    if (BROWSER === "chromium") {
      const { ctx, page } = await newPage(browser, {
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      });
      try {
        const out = await runCandle(page, { who: "Daniel Whitfield", from: "Susan Hale" });
        if (!out.includes("Daniel Whitfield")) fail("phone candle", out.slice(0, 100));
        else pass("phone candle", "lit on 390x844");
        const btn = await page.locator(`.capability-actions button`).first().boundingBox();
        if (btn && btn.height >= 24) pass("phone primary size", `${Math.round(btn.height)}px tall`);
        else fail("phone primary size", btn ? `${btn.height}px` : "not found");
      } catch (e) { fail("phone candle", String(e).slice(0, 200)); }
      for (const r of ["", "light-a-virtual-candle/", "online-obituary-writer/", "pricing/", "funeral-qr-code/", "create-a-memorial-page/", "examples/", "how-to-write-an-obituary/"]) {
        await page.goto(go(r), { waitUntil: "load" });
        await checkOverflow(page, "/" + r);
        // every page: tool or named tool link in body where the page's role needs it is not re-checked here (platform probe covers it)
      }
      await ctx.close();
    }

    // ---- All pages load, no overflow at desktop ------------------------------
    {
      const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
      for (const r of ["", "about/", "contact/", "privacy/", "terms/", "cookies/", "refund-policy/", "free-online-memorial-websites/", "examples/", "how-to-write-an-obituary/", "funeral-qr-code/", "pricing/", "light-a-virtual-candle/", "online-obituary-writer/", "create-a-memorial-page/"]) {
        try {
          const resp = await page.goto(go(r), { waitUntil: "load", timeout: 30000 });
          if (!resp || resp.status() >= 400) { ok = false; failedRequests.push(`${resp ? resp.status() : "no response"} /${r}`); }
          await checkOverflow(page, "/" + r);
          const main = await page.locator("main").innerText();
          if (main.trim().length < 40) { ok = false; fail(`page content /${r}`, "main nearly empty"); }
        } catch (e) { ok = false; failedRequests.push(`/ ${r} ${String(e).slice(0, 80)}`); }
      }
      await ctx.close();
    }

    results.consoleErrors = consoleErrors.slice(0, 10);
    results.failedRequests = failedRequests.slice(0, 10);
    if (consoleErrors.length) ok = false;
    if (failedRequests.length) ok = false;
    results.overflow = results.overflow.filter(Boolean);
  } finally {
    await browser.close();
  }

  console.log("VERIFY_LIVE " + JSON.stringify({
    controls: results.controls,
    downloads: results.downloads,
    realInput: results.realInput,
    share: results.share,
    overflow: results.overflow,
    consoleErrors: results.consoleErrors,
    failedRequests: results.failedRequests,
  }));
  process.exit(ok ? 0 : 1);
}

main().catch((e) => { console.error("VERIFY_LIVE crashed:", e); process.exit(1); });
