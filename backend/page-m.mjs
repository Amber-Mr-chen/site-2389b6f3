// The /m/{slug}/ pages, served by the Worker from D1 and R2:
//   GET  /m/{slug}/                     the memorial page (or the family gate)
//   POST /m/{slug}/gate                 password check -> family cookie
//   GET  /m/{slug}/media/{photoId}      photo bytes from R2
//   GET  /m/{slug}/export/{kind}.pdf    signed keepsake downloads
//   GET  /m/{slug}/edit/?token=...      the family edit page
// Rendered in the site's own design; forms post to the site's own API.
import examples from "./fictional-examples.json" with { type: "json" };
import { pbkdf2Verify, escapeHtml, ensureSchema } from "./core.mjs";
import { buildQrPosterPdf, buildBookletPdf, buildKeepsakePdf } from "./pdf.mjs";

const CSS = `:root{--bg:#1f2830;--surface:#2a3640;--text:#f4eee3;--soft:#c3cdc9;--faint:#8b9aa3;--accent:#e2a35c;--sage:#9db8ac;--edge:#78868f;--ink:#26201a}
*{box-sizing:border-box}
html{background:var(--bg)}
body{margin:0;background:var(--bg);color:var(--text);font:17px/1.6 'Source Sans 3',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent)}
.m-bar{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px clamp(16px,4vw,32px);border-bottom:1px solid #39485a}
.m-brand{font-family:'Source Serif 4',Georgia,serif;font-size:19px;color:var(--text);text-decoration:none}
.m-bar nav a{color:var(--soft);text-decoration:none;font-size:15px;margin-left:16px}
.m-bar nav a:hover{color:var(--text)}
main{max-width:840px;margin:0 auto;padding:40px clamp(16px,4vw,32px) 72px}
.m-name{font-family:'Source Serif 4',Georgia,serif;font-weight:400;font-size:clamp(34px,6vw,52px);line-height:1.15;margin:8px 0 6px;text-wrap:balance}
.m-dates{color:var(--soft);font-size:18px;margin:0 0 8px}
.m-count{color:var(--faint);font-size:15px;margin:0}
.m-portrait{width:100%;max-width:420px;border-radius:12px;display:block;margin:22px 0 6px}
.m-portrait figcaption{color:var(--faint);font-size:13px;margin-top:8px}
.m-story{font-size:18px;line-height:1.65;color:var(--text);max-width:70ch;white-space:pre-line}
.m-section{margin-top:44px}
h2{font-family:'Source Serif 4',Georgia,serif;font-weight:400;font-size:26px;margin:0 0 6px;color:var(--text);text-wrap:balance}
.m-rule{width:64px;height:3px;background:var(--accent);border:0;margin:10px 0 18px}
.m-service{background:var(--surface);border-radius:12px;padding:20px 22px;color:var(--soft);white-space:pre-line;font-size:16px}
.m-candles{list-style:none;margin:18px 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px}
.m-candles li{background:var(--surface);border-radius:10px;padding:14px 16px;font-size:15px}
.m-candles .who{color:var(--text);font-weight:600}
.m-candles .say{color:var(--soft);display:block;margin-top:2px}
.m-candles .when{color:var(--faint);font-size:13px;display:block;margin-top:6px}
.m-form{background:var(--surface);border-radius:12px;padding:20px 22px;max-width:560px}
.m-form label{display:block;font-size:14px;color:var(--soft);margin:12px 0 4px}
.m-form label:first-child{margin-top:0}
.m-form input,.m-form textarea{width:100%;background:#202a33;border:1px solid var(--edge);border-radius:8px;color:var(--text);padding:10px 12px;font:15px/1.5 'Source Sans 3',sans-serif}
.m-form input:focus,.m-form textarea:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:var(--accent)}
.m-form button{margin-top:16px;background:var(--accent);color:var(--ink);border:0;border-radius:8px;padding:12px 22px;font:600 16px 'Source Sans 3',sans-serif;cursor:pointer}
.m-form button:hover{background:#eeb678}
.m-form button:active{background:#c98a44}
.m-status{min-height:1.4em;color:var(--sage);font-size:15px;margin:10px 0 0}
.m-status[data-error="1"]{color:#e2a35c}
.m-msgs{list-style:none;margin:18px 0;padding:0;display:grid;gap:12px}
.m-msgs li{background:var(--surface);border-radius:10px;padding:16px 18px}
.m-msgs .who{color:var(--text);font-weight:600;font-size:15px}
.m-msgs p{margin:6px 0 0;color:var(--soft);font-size:15px}
.m-note{color:var(--faint);font-size:14px}
.m-footer{border-top:1px solid #39485a;padding:22px clamp(16px,4vw,32px);color:var(--faint);font-size:14px;display:flex;flex-wrap:wrap;gap:8px 22px;justify-content:space-between}
.m-gate{min-height:70vh;display:grid;place-items:center;padding:24px}
.m-card{background:var(--surface);border-radius:14px;padding:34px 32px;max-width:420px;width:100%}
.m-err{color:#e2a35c;font-size:14px;min-height:1.3em;margin:8px 0 0}
.m-ed{max-width:760px}
.m-ed .row{margin:14px 0}
.m-ed select{width:100%;background:#202a33;border:1px solid var(--edge);border-radius:8px;color:var(--text);padding:10px 12px;font:15px 'Source Sans 3',sans-serif}
.m-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}
.m-btn2{background:transparent;color:var(--text);border:1px solid var(--edge);border-radius:8px;padding:10px 18px;font:600 15px 'Source Sans 3',sans-serif;cursor:pointer}
.m-btn2:hover{border-color:var(--accent);color:var(--accent)}
.m-pend{list-style:none;padding:0;display:grid;gap:10px}
.m-pend li{background:var(--surface);border-radius:10px;padding:14px 16px;display:flex;justify-content:space-between;gap:14px;align-items:center;font-size:15px}
@media (max-width:560px){.m-candles{grid-template-columns:1fr 1fr}}
.m-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px} .m-gitem{margin:0} .m-gallery img{width:100%;height:210px;object-fit:cover;border-radius:10px;display:block}`;

function pageResponse(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", ...headers },
  });
}
function seeOther(location, extraHeaders = {}) {
  return new Response(null, { status: 303, headers: { location, ...extraHeaders } });
}
function e(v) {
  return escapeHtml(String(v ?? ""));
}

// The page_view every visit records. The Next app fires it from the
// PageViewTracker mounted in app/layout.tsx (lib/events.ts → trackPageView),
// but /m/ pages are rendered here by the Worker, outside that layout, so the
// same behavior is inlined below and appended by shell() to every /m/ HTML
// response. Keep it in step with lib/events.ts: DNT/GPC visitors are not
// counted, the StoredEvent shape of track(), one POST per page load. The
// script sits at the end of the body, so it never blocks rendering.
const PAGE_VIEW_SCRIPT = `<script>
(function () {
  if (window.__shipsitePageViewSent) return;
  window.__shipsitePageViewSent = true;
  var nav = navigator;
  if (nav.globalPrivacyControl === true || nav.doNotTrack === "1") return;
  var path = new URL(document.URL).pathname;
  var props = { path: path, entrance: true };
  try {
    window.__shipsiteEvents = window.__shipsiteEvents || [];
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "page_view", path: path, entrance: true });
    if (typeof window.gtag === "function") window.gtag("event", "page_view", props);
    if (typeof window.plausible === "function") window.plausible("page_view", { props: props });
    if (typeof window.clarity === "function") window.clarity("event", "page_view");
  } catch (err) {}
  var mode = document.documentElement.dataset.analyticsMode || "aggregate";
  function uuid(prefix) {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }
  var sid = null;
  try {
    var store = mode === "aggregate" ? window.sessionStorage : window.localStorage;
    sid = store.getItem("shipsite_sid");
    if (!sid) { sid = uuid("s"); store.setItem("shipsite_sid", sid); }
  } catch (err) { sid = null; }
  var stored = {
    name: "page_view",
    props: props,
    sid: sid,
    attempt_id: uuid("a"),
    page_path: path,
    ts: new Date().toISOString()
  };
  try { window.__shipsiteEvents.push(stored); } catch (err) {}
  try {
    var blob = new Blob([JSON.stringify(stored)], { type: "application/json" });
    if (typeof nav.sendBeacon === "function") nav.sendBeacon("/api/_site/events", blob);
    else fetch("/api/_site/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(stored), keepalive: true });
  } catch (err) {}
})();
</script>`;

function shell(title, body, status = 200) {
  return pageResponse(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<style>${CSS}</style>
</head>
<body>
${body}
${PAGE_VIEW_SCRIPT}
</body>
</html>`,
    status,
  );
}

function notFound() {
  return shell(
    "Page not found - Everlight Memorial",
    `<header class="m-bar"><a class="m-brand" href="/">Everlight Memorial</a><nav><a href="/">Create a page</a></nav></header>
<main><div class="m-gate"><div class="m-card"><h1 style="font-family:'Source Serif 4',Georgia,serif;font-weight:400;margin:0 0 10px">We couldn't find that page</h1>
<p style="color:var(--soft);margin:0">The memorial may have been removed, or the address is not quite right. You can <a href="/">create a page of your own</a>.</p>
</div></div></main>
<footer class="m-footer"><span>Everlight Memorial - free memorial pages</span></footer>`,
    404,
  );
}

function candleSvg() {
  return `<svg viewBox="0 0 24 32" width="26" height="34" aria-hidden="true" style="flex:none">
<path d="M12 2.5 C15.6 6.8 17.2 9.5 17.2 12.2 A5.2 5.2 0 0 1 6.8 12.2 C6.8 9.5 8.4 6.8 12 2.5 Z" fill="#e2a35c"/>
<path d="M12 7.6 C13.7 10 14.3 11.3 14.3 12.8 A2.3 2.3 0 0 1 9.7 12.8 C9.7 11.3 10.3 10 12 7.6 Z" fill="#f6d9a0"/>
<rect x="11.4" y="16.4" width="1.2" height="2.8" rx="0.6" fill="#5c4a3a"/>
<rect x="8" y="19.2" width="8" height="10.8" rx="2" fill="#efe6d4"/>
<rect x="8" y="19.2" width="8" height="2.6" rx="1.3" fill="#f8f1e2"/></svg>`;
}

function cookieOk(request, row) {
  const cm = (request.headers.get("cookie") || "").match(
    new RegExp(`(?:^|;\\s*)msk_${row.slug}=([a-f0-9]+)`),
  );
  if (!cm || !row.password_hash) return false;
  return cm[1] === row.password_hash.split("$")[3];
}

async function loadMemorial(db, slug) {
  const row = await db.prepare("SELECT * FROM memorials WHERE slug = ?").bind(slug).first();
  if (!row) return null;
  const photos = (
    await db
      .prepare("SELECT id, width, height FROM memorial_photos WHERE memorial_id = ? ORDER BY position, created_at")
      .bind(row.id)
      .all()
  ).results;
  const candleCount = (
    await db.prepare("SELECT COUNT(*) AS c FROM candles WHERE memorial_slug = ?").bind(slug).first()
  ).c;
  const candles = (
    await db
      .prepare("SELECT person, message, created_at FROM candles WHERE memorial_slug = ? ORDER BY created_at DESC LIMIT 12")
      .bind(slug)
      .all()
  ).results;
  const messages = (
    await db
      .prepare("SELECT visitor_name, condolence, approved_at FROM guestbook_messages WHERE memorial_slug = ? AND status = 'approved' ORDER BY approved_at DESC LIMIT 50")
      .bind(slug)
      .all()
  ).results;
  return { row, photos, candleCount, candles, messages };
}

function gatePage(slug, wrong) {
  return shell(
    "Family and friends only",
    `<header class="m-bar"><a class="m-brand" href="/">Everlight Memorial</a><nav><a href="/">Create a page</a></nav></header>
<main><div class="m-gate"><form class="m-card" method="post" action="/m/${e(slug)}/gate">
<h1 style="font-family:'Source Serif 4',Georgia,serif;font-weight:400;font-size:28px;margin:0 0 8px">Family and friends only</h1>
<p style="color:var(--soft);margin:0 0 4px">This page is private. Enter the password the family chose.</p>
<label for="pw" style="display:block;font-size:14px;color:var(--soft);margin:16px 0 4px">Password</label>
<input id="pw" name="password" type="password" required autocomplete="current-password" style="width:100%;background:#202a33;border:1px solid var(--edge);border-radius:8px;color:var(--text);padding:10px 12px;font-size:15px">
<p class="m-err" role="status">${wrong ? "That password is not the one for this page." : ""}</p>
<button style="margin-top:6px;background:var(--accent);color:var(--ink);border:0;border-radius:8px;padding:12px 22px;font:600 16px 'Source Sans 3',sans-serif;cursor:pointer">Open the page</button>
</form></div></main>`,
    wrong ? 403 : 200,
  );
}

function memorialPage(slug, data) {
  const { row, photos, candleCount, candles, messages } = data;
  const fictional = ["margaret-ellis", "peter-lawton", "barney"].includes(slug);
  const portrait = fictional ? null : photos[0];
  const candleItems = candles
    .map(
      (c) => `<li>${candleSvg()}<span class="who">${e(c.person)}</span>${
        c.message ? `<span class="say">&ldquo;${e(c.message)}&rdquo;</span>` : ""
      }<time class="when" datetime="${e(c.created_at)}">${e(c.created_at.slice(0, 10))}</time></li>`,
    )
    .join("");
  const gallery =
    !fictional && photos.length > 1
      ? `<section class="m-section" id="gallery"><h2>Photo gallery</h2><hr class="m-rule"><div class="m-gallery">${photos
          .slice(1)
          .map(
            (p) =>
              `<figure class="m-gitem"><img src="/m/${e(slug)}/media/${e(p.id)}" alt="Photo of ${e(row.name)}" loading="lazy"${p.width ? ` width="${e(p.width)}"` : ""}${p.height ? ` height="${e(p.height)}"` : ""}></figure>`,
          )
          .join("")}</div></section>`
      : "";
  const messagesHtml = messages.length
    ? `<ul class="m-msgs">${messages
        .map(
          (m) => `<li><span class="who">${e(m.visitor_name)}</span><p>${e(m.condolence)}</p></li>`,
        )
        .join("")}</ul>`
    : `<p class="m-note">No messages yet. The first condolence is below.</p>`;

  return shell(
    `${row.name} - Everlight Memorial`,
    `<header class="m-bar"><a class="m-brand" href="/">Everlight Memorial</a><nav><a href="/">Create a page</a></nav></header>
<main>
<p class="m-count"><span id="candle-count">${candleCount}</span> candles lit for ${e(row.name)}</p>
${fictional ? `<p class="m-note">Fictional memorial example — not a real family’s page.</p><div class="m-note" role="img" aria-label="Initials">${e(row.name.split(/\s+/).map(n => n[0]).join(""))}</div>` : ""}
<h1 class="m-name">${e(row.name)}</h1>
<p class="m-dates">${e(row.birth_date)} &ndash; ${e(row.death_date)}</p>
${
  portrait
    ? `<figure style="margin:0"><img class="m-portrait" src="/m/${e(slug)}/media/${e(portrait.id)}" alt="Photo of ${e(row.name)}"${portrait.width ? ` width="${portrait.width}"` : ""}${portrait.height ? ` height="${portrait.height}"` : ""}><figcaption>Shared by the family</figcaption></figure>`
    : ""
}
${gallery}
<section class="m-section"><h2>A life remembered</h2><hr class="m-rule"><p class="m-story">${e(row.story)}</p></section>
${
  row.service
    ? `<section class="m-section"><h2>The service</h2><hr class="m-rule"><div class="m-service">${e(row.service)}</div></section>`
    : ""
}
${
  row.donation_link
    ? `<section class="m-section"><h2>Donations</h2><hr class="m-rule"><p>Donations go straight to the family — the platform takes no cut.</p><p><a class="m-donation" rel="nofollow noopener" target="_blank" href="${e(row.donation_link)}">${e(row.donation_link)}</a></p></section>`
    : ""
}
<section class="m-section" id="candles"><h2>Light a candle</h2><hr class="m-rule">
<ul class="m-candles">${candleItems}</ul>
<form class="m-form" id="candle-form">
<label for="cp">Your name</label><input id="cp" name="person" required maxlength="80" autocomplete="name">
<label for="cm">A few words (optional)</label><input id="cm" name="message" maxlength="400">
<button type="submit">Light a candle</button>
<p class="m-status" data-status role="status" aria-live="polite"></p>
</form></section>
<section class="m-section" id="condolences"><h2>Guestbook</h2><hr class="m-rule">
${messagesHtml}
<form class="m-form" id="guest-form">
<label for="gn">Your name</label><input id="gn" name="visitor_name" required maxlength="80" autocomplete="name">
<label for="gc">Your condolence</label><textarea id="gc" name="condolence" rows="3" required maxlength="2000"></textarea>
<button type="submit">Send condolence</button>
<p class="m-status" data-status role="status" aria-live="polite"></p>
<p class="m-note" style="margin-top:10px">Messages are read by the family before they appear.</p>
</form></section>
</main>
<footer class="m-footer"><span>This page is kept by the family with Everlight Memorial.</span><span><a href="/">Create a free memorial page</a></span></footer>
<script>
(function () {
  var SLUG = ${JSON.stringify(slug)};
  function hook(id, fn) {
    var f = document.getElementById(id);
    if (!f) return;
    f.addEventListener("submit", function (ev) { ev.preventDefault(); fn(f, f.querySelector("[data-status]")); });
  }
  hook("candle-form", async function (f, st) {
    st.removeAttribute("data-error");
    st.textContent = "Lighting the candle...";
    try {
      var res = await fetch("/api/candles", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ person: f.person.value.trim(), message: f.message.value.trim(), memorial_slug: SLUG }) });
      var data = await res.json().catch(function () { return {}; });
      if (res.ok) {
        var c = document.getElementById("candle-count");
        if (c && data.count) c.textContent = String(data.count);
        st.textContent = "Your candle is lit. Thank you.";
        f.reset();
      } else if (res.status === 429) {
        st.setAttribute("data-error", "1");
        st.textContent = "A few candles a minute is the limit - try again shortly.";
      } else {
        st.setAttribute("data-error", "1");
        st.textContent = data.detail || "That did not go through. Please try again.";
      }
    } catch (err) {
      st.setAttribute("data-error", "1");
      st.textContent = "No connection - try again.";
    }
  });
  hook("guest-form", async function (f, st) {
    st.removeAttribute("data-error");
    st.textContent = "Sending...";
    try {
      var res = await fetch("/api/guestbook", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ memorial_slug: SLUG, visitor_name: f.visitor_name.value.trim(), condolence: f.condolence.value.trim() }) });
      var data = await res.json().catch(function () { return {}; });
      if (res.ok) {
        st.textContent = "Thank you - your message is with the family for approval.";
        f.reset();
      } else if (res.status === 429) {
        st.setAttribute("data-error", "1");
        st.textContent = "A few messages an hour is the limit - please try again later.";
      } else {
        st.setAttribute("data-error", "1");
        st.textContent = data.detail || "That did not go through. Please try again.";
      }
    } catch (err) {
      st.setAttribute("data-error", "1");
      st.textContent = "No connection - try again.";
    }
  });
})();
</script>`,
  );
}

async function renderMemorial(request, env, db, slug, url) {
  const data = await loadMemorial(db, slug);
  if (!data) return notFound();
  if (data.row.privacy === "password" && !cookieOk(request, data.row)) {
    return gatePage(slug, url.searchParams.get("wrong") === "1");
  }
  return memorialPage(slug, data);
}

async function gatePassword(request, db, slug) {
  const row = await db.prepare("SELECT * FROM memorials WHERE slug = ?").bind(slug).first();
  if (!row) return notFound();
  let password = "";
  try {
    const form = await request.formData();
    password = String(form.get("password") || "");
  } catch {
    password = "";
  }
  if (row.password_hash && (await pbkdf2Verify(password, row.password_hash))) {
    return seeOther(`/m/${slug}/`, {
      "set-cookie": `msk_${slug}=${row.password_hash.split("$")[3]}; HttpOnly; Secure; SameSite=Lax; Path=/m/${slug}/; Max-Age=86400`,
    });
  }
  return seeOther(`/m/${slug}/?wrong=1`);
}

async function serveMedia(env, db, slug, photoId) {
  const row = await db
    .prepare("SELECT p.r2_key FROM memorial_photos p JOIN memorials m ON m.id = p.memorial_id WHERE m.slug = ? AND p.id = ?")
    .bind(slug, photoId)
    .first();
  if (!row) return notFound();
  const obj = await env.MEDIA.get(row.r2_key);
  if (!obj) return notFound();
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("cache-control", "private, max-age=3600");
  return new Response(obj.body, { headers });
}

async function signExport(keyHex, slug, kind, exp) {
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(keyHex.match(/.{2}/g).map((h) => parseInt(h, 16))),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${slug}.${kind}.${exp}`));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

async function serveExport(env, db, slug, kind, url) {
  const exp = Number(url.searchParams.get("exp") || 0);
  const sig = url.searchParams.get("sig") || "";
  const row = await db.prepare("SELECT * FROM memorials WHERE slug = ?").bind(slug).first();
  if (!row || !exp || exp < Math.floor(Date.now() / 1000)) return notFound();
  const expected = await signExport(row.manage_token_hash, slug, kind, exp);
  if (!sig || sig !== expected) return notFound();
  const photos = (
    await db
      .prepare("SELECT r2_key FROM memorial_photos WHERE memorial_id = ? ORDER BY position, created_at")
      .bind(row.id)
      .all()
  ).results;
  const photoBytes = [];
  for (const ph of photos.slice(0, 12)) {
    const obj = await env.MEDIA.get(ph.r2_key);
    if (obj) photoBytes.push({ bytes: new Uint8Array(await obj.arrayBuffer()) });
  }
  const pageUrl = `${url.origin}/m/${slug}/`;
  let pdf;
  if (kind === "booklet") {
    pdf = buildBookletPdf({
      name: row.name,
      born: row.birth_date,
      died: row.death_date,
      story: row.story,
      service: row.service,
      photos: photoBytes,
      url: pageUrl,
    });
  } else if (kind === "keepsake_card") {
    pdf = buildKeepsakePdf({ name: row.name, born: row.birth_date, died: row.death_date, url: pageUrl });
  } else {
    pdf = buildQrPosterPdf({ name: row.name, born: row.birth_date, died: row.death_date, url: pageUrl });
  }
  return new Response(pdf, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${slug}-${kind}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}

function editPage(slug, row, pending, token) {
  const pendingHtml = pending.length
    ? `<ul class="m-pend">${pending
        .map(
          (p) =>
            `<li data-gid="${e(p.id)}"><span><strong>${e(p.visitor_name)}</strong> &mdash; ${e(p.condolence)}</span><button class="m-btn2" type="button" data-approve="${e(p.id)}">Approve</button></li>`,
        )
        .join("")}</ul>`
    : `<p class="m-note">No messages waiting. New condolences appear here for approval.</p>`;
  return shell(
    `Edit ${row.name} - Everlight Memorial`,
    `<header class="m-bar"><a class="m-brand" href="/">Everlight Memorial</a><nav><a href="/m/${e(slug)}/">View page</a></nav></header>
<main class="m-ed">
<h1 style="font-family:'Source Serif 4',Georgia,serif;font-weight:400;font-size:34px;margin:0 0 4px">Edit ${e(row.name)}&rsquo;s page</h1>
<p style="color:var(--soft);margin:0">Changes are live as soon as you save. This page works without an account; keep its address private.</p>
<form id="edit-form" class="m-form" style="max-width:none;margin-top:26px">
<label for="es">Story</label><textarea id="es" name="story" rows="7" maxlength="4000">${e(row.story)}</textarea>
<label for="ev">Service details</label><textarea id="ev" name="service" rows="3" maxlength="600">${e(row.service)}</textarea>
<label for="ed">Donations link (optional)</label><input id="ed" name="donation_link" type="url" placeholder="https://…" maxlength="300" value="${e(row.donation_link || "")}">
<label for="ep">Who can open the page</label>
<select id="ep" name="privacy">
<option value="public"${row.privacy === "public" ? " selected" : ""}>Anyone with the address</option>
<option value="unlisted"${row.privacy === "unlisted" ? " selected" : ""}>Only people who have the exact address (not searchable)</option>
<option value="password"${row.privacy === "password" ? " selected" : ""}>Family password</option>
</select>
<div class="row" id="pw-row"${row.privacy === "password" ? "" : ' style="display:none"'}>
<label for="epw">Family password${row.password_hash ? " (leave as is to keep it)" : ""}</label>
<input id="epw" name="password" type="password" autocomplete="new-password" style="width:100%;background:#202a33;border:1px solid var(--edge);border-radius:8px;color:var(--text);padding:10px 12px;font-size:15px">
</div>
<button type="submit" style="margin-top:16px;background:var(--accent);color:var(--ink);border:0;border-radius:8px;padding:12px 22px;font:600 16px 'Source Sans 3',sans-serif;cursor:pointer">Save changes</button>
<p class="m-status" data-status role="status" aria-live="polite"></p>
</form>
<section class="m-section"><h2>Condolences waiting for approval</h2><hr class="m-rule">${pendingHtml}</section>
<section class="m-section"><h2>Keepsakes to print and share</h2><hr class="m-rule">
<p class="m-note">The QR poster comes with the Tribute pass; the booklet and the keepsake card come with Legacy. <a href="/pricing/">See what each pass includes</a>.</p>
<div class="m-actions">
<button class="m-btn2" type="button" data-export="qr_poster">Download the QR poster</button>
<button class="m-btn2" type="button" data-export="booklet">Download the memorial booklet</button>
<button class="m-btn2" type="button" data-export="keepsake_card">Download the keepsake card</button>
</div>
<p class="m-status" data-export-status role="status" aria-live="polite"></p>
</section>
</main>
<footer class="m-footer"><span>Everlight Memorial - free memorial pages</span></footer>
<script>
(function () {
  var SLUG = ${JSON.stringify(slug)};
  var TOKEN = ${JSON.stringify(token)};
  var st = document.querySelector("[data-status]");
  document.getElementById("ep").addEventListener("change", function (ev) {
    document.getElementById("pw-row").style.display = ev.target.value === "password" ? "" : "none";
  });
  document.getElementById("edit-form").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var f = ev.target;
    st.removeAttribute("data-error");
    st.textContent = "Saving...";
    var body = { story: f.story.value, service: f.service.value, privacy: f.privacy.value, donation_link: f.donation_link.value };
    if (f.password.value) body.password = f.password.value;
    try {
      var res = await fetch("/api/memorials/" + SLUG, { method: "PATCH",
        headers: { "content-type": "application/json", "x-manage-token": TOKEN },
        body: JSON.stringify(body) });
      var data = await res.json().catch(function () { return {}; });
      if (res.ok) st.textContent = "Saved. The page is updated.";
      else { st.setAttribute("data-error", "1"); st.textContent = data.detail || "That did not save. Please try again."; }
    } catch (err) { st.setAttribute("data-error", "1"); st.textContent = "No connection - try again."; }
  });
  document.querySelectorAll("[data-approve]").forEach(function (b) {
    b.addEventListener("click", async function () {
      b.textContent = "Approving...";
      try {
        var res = await fetch("/api/guestbook/" + b.getAttribute("data-approve") + "/approve", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ token: TOKEN }) });
        if (res.ok) { var li = b.closest("li"); if (li) li.remove(); b.textContent = "Approved"; }
        else b.textContent = "Try again";
      } catch (err) { b.textContent = "Try again"; }
    });
  });
  var est = document.querySelector("[data-export-status]");
  document.querySelectorAll("[data-export]").forEach(function (b) {
    b.addEventListener("click", async function () {
      est.removeAttribute("data-error");
      est.textContent = "Preparing the PDF...";
      try {
        var res = await fetch("/api/memorials/" + SLUG + "/exports", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ kind: b.getAttribute("data-export"), token: TOKEN }) });
        var data = await res.json().catch(function () { return {}; });
        if (res.ok) { est.textContent = "Downloading..."; window.location.href = data.download_url; }
        else if (res.status === 402) {
          est.setAttribute("data-error", "1");
          est.textContent = data.detail || "Keepsakes come with a pass.";
        } else { est.setAttribute("data-error", "1"); est.textContent = data.detail || "That did not work. Please try again."; }
      } catch (err) { est.setAttribute("data-error", "1"); est.textContent = "No connection - try again."; }
    });
  });
})();
</script>`,
  );
}

async function renderEdit(request, env, db, slug, url) {
  const token = url.searchParams.get("token") || "";
  const row = await db.prepare("SELECT * FROM memorials WHERE slug = ?").bind(slug).first();
  if (!row) return notFound();
  if (!token || (await sha256(token)) !== row.manage_token_hash) {
    return shell(
      "This edit link is not valid",
      `<header class="m-bar"><a class="m-brand" href="/">Everlight Memorial</a><nav><a href="/">Create a page</a></nav></header>
<main><div class="m-gate"><div class="m-card"><h1 style="font-family:'Source Serif 4',Georgia,serif;font-weight:400;font-size:26px;margin:0 0 8px">This edit link is not valid</h1>
<p style="color:var(--soft);margin:0">Edit links are personal to the family. Use the link you saved when you created the page, or the one in your publish confirmation.</p>
</div></div></main>`,
      403,
    );
  }
  const pending = (
    await db
      .prepare("SELECT id, visitor_name, condolence FROM guestbook_messages WHERE memorial_slug = ? AND status = 'pending' ORDER BY created_at ASC LIMIT 100")
      .bind(slug)
      .all()
  ).results;
  return editPage(slug, row, pending, token);
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function handleMemorialRoute(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const db = env.DB;
  try {
    // Fixed fictional examples must stay readable even when D1 is unavailable.
    const example = path.match(/^\/m\/(margaret-ellis|peter-lawton|barney)\/?$/);
    if (example && (request.method === "GET" || request.method === "HEAD")) {
      if (!path.endsWith("/")) {
        url.pathname += "/";
        return new Response(null, { status: 308, headers: { location: url.href } });
      }
      const response = memorialPage(example[1], examples[example[1]]);
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (!db) return notFound();
    await ensureSchema(db);
    let m = path.match(/^\/m\/([a-z0-9-]+)\/?$/i);
    if (m) {
      if (!path.endsWith("/")) return new Response(null, { status: 308, headers: { location: `/m/${m[1]}/` } });
      if (request.method === "GET" || request.method === "HEAD") return await renderMemorial(request, env, db, m[1], url);
      return notFound();
    }
    m = path.match(/^\/m\/([a-z0-9-]+)\/gate$/i);
    if (m && request.method === "POST") return await gatePassword(request, db, m[1]);
    m = path.match(/^\/m\/([a-z0-9-]+)\/media\/([a-z0-9_-]+)$/i);
    if (m && request.method === "GET") return await serveMedia(env, db, m[1], m[2]);
    m = path.match(/^\/m\/([a-z0-9-]+)\/export\/(qr_poster|booklet|keepsake_card)\.pdf$/i);
    if (m && request.method === "GET") return await serveExport(env, db, m[1], m[2].toLowerCase(), url);
    m = path.match(/^\/m\/([a-z0-9-]+)\/edit\/$/i);
    if (m && request.method === "GET") return await renderEdit(request, env, db, m[1], url);
    return notFound();
  } catch (err) {
    console.error("memorial-route-error", path, err?.message ?? err);
    return shell(
      "Something went wrong",
      `<header class="m-bar"><a class="m-brand" href="/">Everlight Memorial</a><nav><a href="/">Create a page</a></nav></header>
<main><div class="m-gate"><div class="m-card"><h1 style="font-family:'Source Serif 4',Georgia,serif;font-weight:400;font-size:26px;margin:0 0 8px">Something went wrong</h1>
<p style="color:var(--soft);margin:0">This page could not be loaded. Please try again in a moment.</p>
</div></div></main>`,
      500,
    );
  }
}
