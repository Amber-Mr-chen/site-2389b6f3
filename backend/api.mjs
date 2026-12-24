// The site's API: memorials, candles, guestbook, AI drafts, exports,
// payments (Waffo), Google sign-in, and the platform's contact + event tables.
import {
  json, html, redirect, nowIso, nano, hex, sha256Hex, slugify,
  pbkdf2Hash, pbkdf2Verify, visitorKey, rateLimit, RateLimitError,
  wantsHtml, readJson, secureOrigin, parseImageSize,
} from "./core.mjs";
import { WaffoPancake, WebhookEventType, verifyWebhook } from "@waffo/pancake-ts";

const TIERS = {
  tribute: { price_usd: 19, pass_days: 31 },
  legacy: { price_usd: 49, pass_days: 31 },
};
const LIMITS = {
  free: { memorial_pages: 1, photos_per_memorial: 10, metered_units_per_month: 0 },
  tribute: { memorial_pages: 1, video_tribute_seconds: 180, photos_per_memorial: 100, metered_units_per_month: 60 },
  legacy: { memorial_pages: 1, video_tribute_seconds: 300, photos_per_memorial: 1000, metered_units_per_month: 300 },
};
const REFUSED_EVENTS = new Set(["checkout_auth_required", "checkout_completed", "checkout_error", "checkout_opened", "checkout_started", "purchase", "refund"]);

const err = (status, error, detail) => json({ error, ...(detail ? { detail } : {}) }, status);

function sanitizeDonationLink(v) {
  const s = String(v || "").trim().slice(0, 300);
  if (!s) return null;
  return /^https:\/\/[^\s]+$/i.test(s) ? s : null;
}

async function getSession(db, request) {
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)shipsite_session=([a-f0-9]+)/);
  if (!m) return null;
  const tokenHash = await sha256Hex(m[1]);
  const row = await db.prepare(
    "SELECT id, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash = ? AND expires_at > ?"
  ).bind(tokenHash, nowIso()).first();
  return row || null;
}

async function passFor(db, email) {
  if (!email) return null;
  const row = await db.prepare(
    "SELECT tier, valid_until, amount_usd FROM orders WHERE account_email = ? AND status = 'paid' AND valid_until > ? ORDER BY created_at DESC LIMIT 1"
  ).bind(email, nowIso()).first();
  return row ? { tier: row.tier, valid_until: row.valid_until } : null;
}

function publicMemorial(row, photoKeys, candleCount) {
  const out = {
    slug: row.slug,
    name: row.name,
    born: row.birth_date,
    died: row.death_date,
    story: row.story,
    service: row.service,
    donation_link: row.donation_link || null,
    privacy: row.privacy,
    photos: photoKeys || [],
  };
  if (candleCount != null) out.candle_count = candleCount;
  return out;
}

// The Worker picks its keys by the environment it runs in (SHIPSITE_ENVIRONMENT
// from wrangler.toml), never by which keys it happens to find: the preview
// charges Waffo's test keys, production the live keys.
function payConfig(env) {
  if (env.SHIPSITE_ENVIRONMENT === "preview") {
    if (!env.PAYMENT_TEST_MERCHANT_ID || !env.PAYMENT_TEST_PRIVATE_KEY) return null;
    return { merchantId: env.PAYMENT_TEST_MERCHANT_ID, privateKey: env.PAYMENT_TEST_PRIVATE_KEY, mode: "test" };
  }
  if (!env.PAYMENT_MERCHANT_ID || !env.PAYMENT_PRIVATE_KEY) return null;
  return { merchantId: env.PAYMENT_MERCHANT_ID, privateKey: env.PAYMENT_PRIVATE_KEY, mode: "live" };
}

function waffo(env) {
  const cfg = payConfig(env);
  if (!cfg) return null;
  return new WaffoPancake({ merchantId: cfg.merchantId, privateKey: cfg.privateKey });
}

async function siteEvent(db, name, path, props = {}) {
  // Counters never carry order, visitor or account references.
  const fields = {};
  if (["tribute", "legacy"].includes(props.plan)) fields.plan = props.plan;
  if (["tribute", "legacy"].includes(props.tier)) fields.tier = props.tier;
  if (Number.isFinite(props.amount_usd)) fields.amount_usd = props.amount_usd;
  if (props.probe === 1) fields.probe = 1;
  const id = nano(REFUSED_EVENTS.has(name) ? "evs" : "evt", 8);
  await db.prepare(
    "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(id, name, path, JSON.stringify(fields), nowIso(), null).run();
  return id;
}

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const db = env.DB;
  const method = request.method;
  const htmlPlease = wantsHtml(request);
  try {
    // ---------- platform: contact form ----------
    if (path === "/api/_site/contact" && method === "POST") {
      const body = await readJson(request);
      const email = String(body.email || "").trim();
      const message = String(body.message || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err(400, "invalid_email", "Please check the reply address.");
      if (message.length < 2) return err(400, "invalid_message", "Please write your message first.");
      await rateLimit(db, "contact", visitorKey(request), 60, 3600);
      const id = nano("msg", 8);
      await db.prepare(
        "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)"
      ).bind(id, String(body.path || "/contact/"), JSON.stringify({
        name: String(body.name || "").slice(0, 120), email, topic: String(body.topic || ""),
        message: message.slice(0, 8000),
      }), nowIso()).run();
      return json({ ok: true, id });
    }
    // ---------- platform: site events ----------
    if (path === "/api/_site/events" && method === "POST") {
      const body = await readJson(request);
      const name = typeof body?.name === "string" ? body.name : "";
      if (!/^[a-z][a-z0-9_]{2,39}$/.test(name)) return err(400, "invalid_event_name");
      // Server-only funnel events (checkout_started, purchase, …) are never accepted from the client.
      if (REFUSED_EVENTS.has(name)) return err(400, "refused_event_name");
      if (request.headers.get("DNT") === "1" || request.headers.get("Sec-GPC") === "1") return json({ ok: true });
      const p = body.path;
      if (!["/pricing/", "/privacy/", "/terms/", "/cookies/", "/about/"].includes(p) ||
          !["page_view", "paywall_shown", "cta_click", "checkout_reminder_shown", "checkout_reminder_saved", "checkout_reminder_resumed"].includes(name) ||
          Object.keys(body).some(key => key !== "name" && key !== "path")) return err(400, "invalid_event");
      await rateLimit(db, "events", "public", 2400, 60);
      const id = await siteEvent(db, name, p);
      if (Math.random() < 0.02) {
        ctx?.waitUntil?.(db.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?").bind(
          new Date(Date.now() - 90 * 864e5).toISOString()).run());
      }
      return json({ ok: true, id });
    }
    // ---------- auth ----------
    if (path === "/api/auth/config") {
      return json({ sign_in_ready: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
    }
    // Preview-only test session (owner asks orq_r1i042i1b0 / orq_r11cfoix34): lets QA and the
    // owner exercise the signed-in header on the preview without a Google round trip, in a
    // fresh page. It creates the same shipsite_sessions row the Google callback does and sets
    // the same cookies. Production answers 404 — there is no way in.
    if (path === "/api/auth/test-session" && method === "GET") {
      if (env.SHIPSITE_ENVIRONMENT === "production") return err(404, "not_found");
      const email = String(url.searchParams.get("email") || "qa.tester@everlight.example").toLowerCase().slice(0, 120);
      const token = hex(32);
      await db.prepare(
        "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, visitor_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(nano("sess", 8), await sha256Hex(token), email, email, visitorKey(request), nowIso(),
        new Date(Date.now() + 864e5).toISOString()).run();
      const returnTo = secureOrigin(url, url.searchParams.get("return") || "/");
      return redirect(returnTo, 302, {
        "set-cookie": [
          `shipsite_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`,
          "shipsite_session_hint=1; Secure; SameSite=Lax; Path=/; Max-Age=86400",
        ],
      });
    }
    if (path === "/api/auth/google/start" && method === "GET") {
      if (!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)) {
        if (htmlPlease) return redirect("/contact/?reason=sign-in", 302, { "x-shipsite-auth": "not-configured" });
        return err(409, "google_auth_not_configured");
      }
      const state = hex(16);
      const returnTo = secureOrigin(url, url.searchParams.get("return") || "/");
      const headers = { "set-cookie": [`w_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`, `w_return=${encodeURIComponent(returnTo.slice(url.origin.length))}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`] };
      const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
      auth.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
      auth.searchParams.set("response_type", "code");
      auth.searchParams.set("scope", "openid email profile");
      auth.searchParams.set("state", state);
      auth.searchParams.set("prompt", "select_account");
      return redirect(auth.toString(), 302, headers);
    }
    if (path === "/api/auth/google/callback" && method === "GET") {
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      const cm = (request.headers.get("cookie") || "").match(/(?:^|;\s*)w_state=([a-f0-9]+)/);
      if (!code || !state || !cm || state !== cm[1]) return redirect("/contact/?reason=sign-in", 302);
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: `${url.origin}/api/auth/google/callback`, grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) return redirect("/contact/?reason=sign-in", 302);
      const { access_token } = await tokenRes.json();
      const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { authorization: `Bearer ${access_token}` },
      });
      if (!infoRes.ok) return redirect("/contact/?reason=sign-in", 302);
      const info = await infoRes.json();
      const email = String(info.email || "").toLowerCase();
      const sub = String(info.sub || "");
      let account = await db.prepare("SELECT id FROM accounts WHERE google_sub = ?").bind(sub).first();
      if (!account) {
        const id = nano("acc", 8);
        await db.prepare(
          "INSERT INTO accounts (id, email, google_sub, created_at) VALUES (?, ?, ?, ?) " +
          "ON CONFLICT(email) DO UPDATE SET google_sub = excluded.google_sub"
        ).bind(id, email, sub, nowIso()).run();
        account = { id };
      }
      const token = hex(32);
      await db.prepare(
        "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, visitor_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(nano("sess", 8), await sha256Hex(token), sub, email, visitorKey(request), nowIso(),
        new Date(Date.now() + 30 * 864e5).toISOString()).run();
      const saved = (request.headers.get("cookie") || "").match(/(?:^|;\s*)w_return=([^;]+)/);
      const returnTo = secureOrigin(url, saved ? decodeURIComponent(saved[1]) : "/");
      // Two cookies: the HttpOnly session the Worker reads, plus a JS-readable hint so the
      // page knows a session is stored before it asks /api/auth/me.
      return redirect(returnTo, 302, {
        "set-cookie": [
          "w_return=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
          "w_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
          `shipsite_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`,
          "shipsite_session_hint=1; Secure; SameSite=Lax; Path=/; Max-Age=2592000",
        ],
      });
    }
    if (path === "/api/auth/me") {
      const session = await getSession(db, request);
      if (!session) return json({ signed_in: false });
      const pass = await passFor(db, session.user_email);
      return json({ signed_in: true, email: session.user_email, account_id: session.user_sub, pass });
    }
    if (path === "/api/auth/logout" && method === "POST") {
      const session = await getSession(db, request);
      if (session) await db.prepare("DELETE FROM shipsite_sessions WHERE id = ?").bind(session.id).run();
      return json({ ok: true }, 200, {
        "set-cookie": [
          "shipsite_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
          "shipsite_session_hint=; Secure; SameSite=Lax; Path=/; Max-Age=0",
        ],
      });
    }
    // ---------- payments ----------
    if (path === "/api/pay/status") {
      const client = waffo(env);
      const bound = Boolean(client && env.WAFFO_STORE_ID && env.WAFFO_PRODUCT_TRIBUTE && env.WAFFO_PRODUCT_LEGACY);
      const cfg = payConfig(env);
      const mode = cfg ? cfg.mode : "test";
      return json({
        keysBound: bound, mode, provider: "waffo",
        project: env.SHIPSITE_PROJECT_ID || null,
        products: { tribute: env.WAFFO_PRODUCT_TRIBUTE || null, legacy: env.WAFFO_PRODUCT_LEGACY || null },
      });
    }
    if (path === "/api/pay/checkout") {
      const plan = url.searchParams.get("plan") || "";
      const offer = String(url.searchParams.get("offer") || "").slice(0, 64);
      const track = (name, props) => siteEvent(db, name, "/pricing/", {
        plan, plan_id: plan, offer_id: offer || null,
        ...(request.headers.has("x-shipsite-probe") ? { probe: 1 } : {}), ...props,
      });
      const tier = TIERS[plan];
      if (!tier) return err(400, "invalid_plan", "Choose the Tribute or Legacy pass.");
      const session = await getSession(db, request);
      if (!session) {
        await track("checkout_auth_required", {});
        const backQuery = offer ? `plan=${plan}&offer=${encodeURIComponent(offer)}` : `plan=${plan}`;
        const back = `/api/auth/google/start?return=${encodeURIComponent(`/api/pay/checkout?${backQuery}`)}`;
        if (htmlPlease) return redirect(back, 302);
        return err(401, "auth_required", "Sign in first — buying needs an account so your pass follows you.");
      }
      const client = waffo(env);
      const productId = plan === "tribute" ? env.WAFFO_PRODUCT_TRIBUTE : env.WAFFO_PRODUCT_LEGACY;
      if (!client || !productId || !env.WAFFO_STORE_ID) {
        await track("checkout_error", { reason: "payment_not_configured" });
        if (htmlPlease) return redirect("/pricing/?checkout=unavailable", 302);
        return err(503, "payment_not_configured");
      }
      const orderId = nano("ord", 8);
      await db.prepare(
        "INSERT INTO orders (id, provider, account_email, tier, amount_usd, status, created_at, updated_at) VALUES (?, 'waffo', ?, ?, ?, 'pending', ?, ?)"
      ).bind(orderId, session.user_email, plan, tier.price_usd, nowIso(), nowIso()).run();
      let checkout;
      try {
        checkout = await client.checkout.authenticated.create({
          productId,
          currency: "USD",
          buyerIdentity: session.user_sub || session.user_email,
          buyerEmail: session.user_email,
          orderMerchantExternalId: orderId,
        });
        if (new URL(checkout.checkoutUrl).protocol !== "https:") throw new Error("Invalid checkout URL");
      } catch (e) {
        await track("checkout_error", { order_id: orderId, reason: "provider_failure" });
        await db.prepare("UPDATE orders SET status = 'failed', updated_at = ? WHERE id = ?").bind(nowIso(), orderId).run();
        return err(502, "checkout_failed", "The payment provider did not return a checkout. Nothing was charged.");
      }
      const handoff = { order_id: orderId, provider: "waffo" };
      await track("checkout_started", handoff);
      await track("checkout_opened", handoff);
      return redirect(checkout.checkoutUrl, 303);
    }
    if (path === "/api/pay/return" && method === "GET") {
      const ref = url.searchParams.get("order") || url.searchParams.get("session_id") || "";
      const order = ref
        ? await db.prepare("SELECT * FROM orders WHERE id = ? OR checkout_session = ?").bind(ref, ref).first()
        : null;
      if (!order) return redirect("/pricing/?status=unknown", 302);
      if (order.status !== "paid") {
        const client = waffo(env);
        if (client) {
          try {
            const found = await client.graphql.query(`query($ref: String!) { payments(filter: { orderMerchantExternalId: { eq: $ref } }) { id orderId status orderMerchantExternalId } }`, { ref: order.id });
            const pay = found && found.payments && found.payments.find((p) => p.status === "COMPLETED" || p.status === "paid");
            if (pay) await markPaid(db, order, pay.orderId || pay.id);
          } catch { /* status stays pending; the webhook remains authoritative */ }
        }
      }
      const fresh = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(order.id).first();
      if (fresh && fresh.status === "paid") {
        return redirect("/?paid=1#builder", 302, {
          "set-cookie": `shipsite_buyer=${fresh.id}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=31536000`,
        });
      }
      return redirect("/pricing/?status=pending", 302);
    }
    if (path === "/api/pay/webhook" && method === "POST") {
      const client = waffo(env);
      if (!client) return err(503, "payment_not_configured");
      const raw = await request.text();
      let event;
      try {
        event = await verifyWebhook(raw, request.headers.get("x-waffo-signature") || "");
      } catch {
        return err(400, "invalid_signature");
      }
      const type = event && (event.type || event.eventType);
      const data = event && (event.data || event);
      if (type === WebhookEventType.OrderCompleted || type === "order.completed" ||
          type === WebhookEventType.CheckoutCompleted || type === "checkout.completed") {
        const ref = data.orderMerchantExternalId || (data.orderMetadata && data.orderMetadata.orderMerchantExternalId) || null;
        const order = ref
          ? await db.prepare("SELECT * FROM orders WHERE id = ?").bind(ref).first()
          : (data.orderId ? await db.prepare("SELECT * FROM orders WHERE provider_ref = ?").bind(data.orderId).first() : null);
        // Grant only when the verified callback's charged amount and currency
        // match the order this checkout created; pending, mismatched or
        // unverifiable orders stay ungranted.
        const charged = Number(data.chargedAmount != null ? data.chargedAmount : data.amount);
        const verified = !!order
          && Number.isFinite(charged)
          && Math.abs(charged - Number(order.amount_usd)) <= 0.01
          && String(data.currency || "").toUpperCase() === "USD";
        if (order && order.status !== "paid" && verified) {
          await markPaid(db, order, data.orderId || data.sessionId || null, data, charged);
          await siteEvent(db, "purchase", "/pricing/", {
            tier: order.tier, amount_usd: charged,
          });
          // checkout_completed fires inside markPaid, so the webhook and the
          // /api/pay/return path each report it exactly once, with plan/tier.
        }
      }
      if (type === WebhookEventType.RefundSucceeded || type === "refund.succeeded") {
        const ref = data.orderMerchantExternalId || null;
        if (ref) await db.prepare("UPDATE orders SET status = 'refunded', valid_until = NULL, updated_at = ? WHERE id = ?").bind(nowIso(), ref).run();
      }
      return json({ ok: true });
    }
    if (path === "/api/pay/plan") {
      const session = await getSession(db, request);
      const pass = session ? await passFor(db, session.user_email) : null;
      const tierName = pass ? pass.tier : "free";
      const out = {
        paid: !!pass,
        plan: tierName,
        limits: LIMITS[tierName],
        used: { metered_units_this_period: 0 },
        plans: {
          free: { price_usd: 0, limits: LIMITS.free },
          tribute: { price_usd: 19, pass_days: 31, limits: LIMITS.tribute },
          legacy: { price_usd: 49, pass_days: 31, limits: LIMITS.legacy },
        },
        offers: [],
      };
      if (session) {
        const cnt = await db.prepare(
          "SELECT count FROM usage_counters WHERE id LIKE ? ORDER BY id DESC LIMIT 1"
        ).bind(`ai:${session.user_email}:%`).first();
        if (cnt) out.used.metered_units_this_period = cnt.count;
      }
      const sid = url.searchParams.get("session_id");
      if (sid) {
        const o = await db.prepare("SELECT id, status, tier FROM orders WHERE checkout_session = ? OR id = ?").bind(sid, sid).first();
        out.session = o ? { id: o.id, status: o.status, tier: o.tier } : { id: sid, status: "unknown" };
      }
      return json(out);
    }
    if (path === "/api/pay/portal" && method === "GET") {
      const session = await getSession(db, request);
      if (!session) {
        if (htmlPlease) return redirect("/api/auth/google/start?return=%2Fapi%2Fpay%2Fportal", 302);
        return err(401, "auth_required");
      }
      const client = waffo(env);
      if (!client || !env.WAFFO_STORE_ID) {
        if (htmlPlease) return html(statusPage("Your passes", "Order history lives with the payment provider once the store is connected. Write to us and we will send your receipts."), 200);
        return err(503, "payment_not_configured");
      }
      try {
        const link = await client.auth.createCustomerPortalLink({
          storeId: env.WAFFO_STORE_ID,
          buyerIdentity: session.user_sub || session.user_email,
        });
        return redirect(link.portalUrl, 302);
      } catch {
        if (htmlPlease) return html(statusPage("Your passes", "We could not open your order page just now. Write to us and we will help."), 200);
        return err(502, "portal_failed");
      }
    }
    // ---------- memorials ----------
    if (path === "/api/memorials" && method === "POST") {
      await rateLimit(db, "memorials", visitorKey(request), 60, 3600);
      const body = await readJson(request);
      const name = String(body.name || "").trim().slice(0, 120);
      const birth = String(body.born || body.birth_date || "").trim().slice(0, 60);
      const death = String(body.died || body.death_date || "").trim().slice(0, 60);
      if (!name) return err(400, "invalid_name", "Give the page a name first.");
      const story = String(body.story || "").slice(0, 20000);
      const service = String(body.service || "").slice(0, 2000);
      const donation = sanitizeDonationLink(body.donation_link) ?? "";
      if (body.donation_link && donation === null) return err(400, "invalid_donation_link", "The donations link must start with https://");
      const privacy = ["public", "unlisted", "password"].includes(body.privacy) ? body.privacy : "public";
      let passwordHash = null;
      if (privacy === "password") {
        const pw = String(body.password || "");
        if (pw.length < 4) return err(400, "invalid_password", "Family password needs at least 4 characters.");
        passwordHash = await pbkdf2Hash(pw);
      }
      const session = await getSession(db, request);
      const base = slugify(name);
      // Bounded clash search: probe at most three suffix candidates, then hand
      // over to the UNIQUE-constraint loop below. The old -2..-49 walk cost one
      // D1 round-trip per taken candidate, so a name like the QA sample's,
      // already published ~85 times, pushed one create past ten seconds and
      // the builder's data-state never reached a terminal state.
      let slug = base;
      for (let i = 2; i <= 4; i++) {
        const clash = await db.prepare("SELECT id FROM memorials WHERE slug = ?").bind(slug).first();
        if (!clash) break;
        slug = `${base}-${i}`;
      }
      const id = nano("mem", 8);
      const manageToken = "mtk_" + hex(24);
      // The clash pre-check above can miss an existing slug (a D1 read replica
      // serving stale data, or the schema bootstrap's seed INSERT landing with
      // this same request), so the UNIQUE constraint on memorials.slug is the
      // real authority: on it, bump the suffix, then move to a time-based one.
      let attempt = slug;
      for (let i = 2; i <= 60; i++) {
        try {
          await db.prepare(
            "INSERT INTO memorials (id, slug, name, birth_date, death_date, story, service, donation_link, privacy, password_hash, manage_token_hash, owner_email, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
          ).bind(id, attempt, name, birth, death, story, service, donation, privacy, passwordHash,
            await sha256Hex(manageToken), session ? session.user_email : null, nowIso(), nowIso()).run();
          slug = attempt;
          break;
        } catch (e) {
          if (!/UNIQUE constraint failed: memorials\.slug/.test(String(e))) throw e;
          // After a couple of suffix probes, go straight to a time-based
          // suffix: a family publishing the same name for the hundredth time
          // must not pay one failed INSERT per earlier page.
          attempt = i <= 4 ? `${base}-${i}` : `${base}-${Date.now().toString(36)}-${hex(3)}`;
        }
      }
      // Echo the stored fields back: the builder's result block is driven by
      // the server's answer (name, dates, story, service as recorded), never
      // by the form's local state.
      return json({
        id, slug, manage_token: manageToken,
        edit_url: `/m/${slug}/edit/?token=${encodeURIComponent(manageToken)}`,
        memorial_url: `/m/${slug}/`,
        memorial: {
          slug, name,
          born: birth, died: death,
          story, service, privacy,
        },
      }, 201);
    }
    let m = path.match(/^\/api\/memorials\/([^/]+)$/);
    if (m) {
      const slug = decodeURIComponent(m[1]);
      const row = await db.prepare("SELECT * FROM memorials WHERE slug = ?").bind(slug).first();
      if (!row) return err(404, "not_found");
      if (method === "GET") {
        let given = "";
        if (row.privacy === "password") {
          given = url.searchParams.get("password") || "";
          const cookieOk = await memorialCookieOk(request, row);
          if (!cookieOk && !(given && (await pbkdf2Verify(given, row.password_hash)))) {
            return err(403, "password_required", "This page is for family and friends. Ask the family for its password.");
          }
        }
        const photos = await photosFor(db, row.id);
        const candleCount = (await db.prepare("SELECT COUNT(*) AS c FROM candles WHERE memorial_slug = ?").bind(slug).first()).c;
        const headers = {};
        if (given) {
          headers["set-cookie"] = `msk_${slug}=${row.password_hash.split("$")[3]}; HttpOnly; Secure; SameSite=Lax; Path=/m/${slug}/; Max-Age=86400`;
        }
        return json(publicMemorial(row, photos.map((p) => p.r2_key), candleCount), 200, headers);
      }      if (method === "PATCH") {
        await rateLimit(db, "patch", visitorKey(request), 60, 3600);
        const body = await readJson(request);
        const token = String(request.headers.get("x-manage-token") || body.token || "");
        const session = await getSession(db, request);
        const tokenOk = !!token && (await sha256Hex(token)) === row.manage_token_hash;
        const sessionOk = !!session && !!row.owner_email && session.user_email === row.owner_email;
        if (!tokenOk && !sessionOk) return err(403, "invalid_token");
        const updates = {};
        if (body.name != null) updates.name = String(body.name).trim().slice(0, 120) || row.name;
        for (const f of ["birth_date", "death_date", "story", "service"]) {
          if (body[f] != null) updates[f] = String(body[f]).slice(0, f === "story" ? 20000 : 2000);
        }
        if (body.donation_link != null) {
          const donation = sanitizeDonationLink(body.donation_link);
          if (body.donation_link && donation === null) return err(400, "invalid_donation_link", "The donations link must start with https://");
          updates.donation_link = donation ?? "";
        }
        if (body.privacy != null) {
          if (!["public", "unlisted", "password"].includes(body.privacy)) return err(400, "invalid_privacy");
          updates.privacy = body.privacy;
          if (body.privacy === "password") {
            const pw = String(body.password || "");
            if (pw.length < 4) return err(400, "invalid_password", "Family password needs at least 4 characters.");
            updates.password_hash = await pbkdf2Hash(pw);
          } else {
            updates.password_hash = null;
          }
        }
        const sets = Object.keys(updates).map((k) => `${k} = ?`).join(", ");
        await db.prepare(`UPDATE memorials SET ${sets}, updated_at = ? WHERE id = ?`)
          .bind(...Object.values(updates), nowIso(), row.id).run();
        const fresh = await db.prepare("SELECT * FROM memorials WHERE id = ?").bind(row.id).first();
        return json({ saved: true, slug: fresh.slug, memorial: publicMemorial(fresh, (await photosFor(db, row.id)).map((p) => p.r2_key)) });
      }
    }
    m = path.match(/^\/api\/memorials\/([^/]+)\/photos$/);
    if (m && method === "GET") {
      const slug = decodeURIComponent(m[1]);
      const row = await db.prepare("SELECT * FROM memorials WHERE slug = ? OR id = ?").bind(slug, slug).first();
      if (!row) return err(404, "not_found");
      if (row.privacy === "password") {
        const cookieOk = await memorialCookieOk(request, row);
        if (!cookieOk) return err(403, "password_required", "This page is for family and friends.");
      }
      const photos = await photosFor(db, row.id);
      return json({ slug: row.slug, count: photos.length, photos: photos.map((p) => ({ id: p.id, url: `/m/${row.slug}/media/${p.id}` })) });
    }
    if (m && method === "POST") {
      const slug = decodeURIComponent(m[1]);
      const row = await db.prepare("SELECT * FROM memorials WHERE slug = ? OR id = ?").bind(slug, slug).first();
      if (!row) return err(404, "not_found");
      const form = await request.formData();
      const token = String(form.get("token") || request.headers.get("x-manage-token") || "");
      if (!token || (await sha256Hex(token)) !== row.manage_token_hash) return err(403, "invalid_token");
      await rateLimit(db, "photos", visitorKey(request), 120, 3600);
      // Owner request (orq_rrnq9pyuhm): the free plan's photo allowance is
      // enforced here on the server, not just in the builder's UI. Tribute
      // lifts it to 100 photos, Legacy has no fixed cap (pricing contract).
      const session = await getSession(db, request);
      const pass = session ? await passFor(db, session.user_email) : null;
      const tier = pass ? pass.tier : "free";
      const photoCap = LIMITS[tier].photos_per_memorial;
      const existingPhotos = (await db.prepare("SELECT COUNT(*) AS c FROM memorial_photos WHERE memorial_id = ?").bind(row.id).first()).c;
      if (existingPhotos >= photoCap) {
        return err(402, "photo_limit", tier === "legacy"
          ? "This Legacy pass keeps up to 1,000 photos per memorial page."
          : tier === "tribute"
            ? "This Tribute pass keeps up to 100 photos per memorial page."
            : "Free memorial pages keep up to 10 photos. A Tribute pass ($19) lifts the cap to 100, and Legacy ($49) to 1,000.");
      }
      const file = form.get("file") || form.get("image");
      if (!(file instanceof File)) return err(400, "no_file", "Choose a photo to add.");
      if (file.size > 10 * 1024 * 1024) return err(413, "too_large", "Photos can be up to 10 MB.");
      const type = file.type || "image/jpeg";
      if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
        return err(415, "unsupported_type", "Photos can be JPEG, PNG or WebP.");
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const dims = parseImageSize(bytes);
      const photoId = nano("ph", 8);
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
      const key = `memorials/${slug}/${photoId}.${ext}`;
      await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: type } });
      const pos = (await db.prepare("SELECT COUNT(*) AS c FROM memorial_photos WHERE memorial_id = ?").bind(row.id).first()).c;
      await db.prepare(
        "INSERT INTO memorial_photos (id, memorial_id, r2_key, width, height, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(photoId, row.id, key, dims ? dims.width : null, dims ? dims.height : null, pos, nowIso()).run();
      return json({
        object_key: key, uploaded: true, id: photoId,
        url: `/m/${slug}/media/${photoId}`,
        width: dims ? dims.width : null, height: dims ? dims.height : null,
      }, 201);
    }
    m = path.match(/^\/api\/memorials\/([^/]+)\/exports$/);
    if (m && method === "POST") {
      const slug = decodeURIComponent(m[1]);
      const row = await db.prepare("SELECT * FROM memorials WHERE slug = ? OR id = ?").bind(slug, slug).first();
      if (!row) return err(404, "not_found");
      const body = await readJson(request);
      const kind = ["qr_poster", "booklet", "keepsake_card"].includes(body.kind) ? body.kind : null;
      if (!kind) return err(400, "invalid_kind", "Choose a poster, booklet or keepsake card.");
      const bodyToken = String(body.token || request.headers.get("x-manage-token") || "");
      const tokenOk = !!bodyToken && (await sha256Hex(bodyToken)) === row.manage_token_hash;
      const session = await getSession(db, request);
      let pass = session ? await passFor(db, session.user_email) : null;
      if (!pass && tokenOk && row.owner_email) pass = await passFor(db, row.owner_email);
      if (!pass) {
        return err(402, "pass_required", tokenOk
          ? "Keepsakes come with the Tribute or Legacy pass. Sign in with the email used at checkout, or start from the pricing page."
          : "Keepsake exports come with the Tribute or Legacy pass. Your page itself stays free forever.");
      }
      if (kind !== "qr_poster" && pass.tier !== "legacy") {
        return err(402, "tier_required", "The memorial booklet and keepsake card come with the Legacy pass.");
      }
      await rateLimit(db, "exports", session ? session.user_email : "token:" + row.slug, 10, 3600);
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const sig = await signExport(row.manage_token_hash, row.slug, kind, exp);
      return json({
        download_url: `/m/${row.slug}/export/${kind}.pdf?exp=${exp}&sig=${sig}`,
        expires_in: 3600,
        expires_at: new Date(exp * 1000).toISOString(),
      }, 201);
    }    // ---------- candles ----------
    if (path === "/api/candles" && method === "POST") {
      // One IP is often a whole household here (care homes, wakes, a family
      // lighting together on one wifi) — the ceiling stops floods, not families.
      await rateLimit(db, "candles", visitorKey(request), 120, 60);
      const body = await readJson(request);
      const person = String(body.person || "").trim().slice(0, 80);
      const message = String(body.message || "").trim().slice(0, 400);
      const slug = String(body.memorial_slug || body.slug || "community").slice(0, 80);
      if (!person) return err(400, "person_required", "Tell us who lights the candle.");
      if (slug !== "community" && !(await db.prepare("SELECT id FROM memorials WHERE slug = ?").bind(slug).first())) {
        return err(404, "not_found");
      }
      // A stable request id makes retries and relighting atomic, without
      // merging dedications from different visitors sharing a name or IP.
      const requestId = String(body.request_id || "");
      const id = /^[a-f0-9-]{36}$/i.test(requestId) ? `cnd_${requestId}` : nano("cnd", 8);
      const lit = nowIso();
      await db.prepare("INSERT OR IGNORE INTO candles (id, memorial_slug, person, message, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(id, slug, person, message, lit).run();
      const saved = await db.prepare("SELECT person, message, memorial_slug, created_at FROM candles WHERE id = ?").bind(id).first();
      if (saved.person !== person || saved.message !== message || saved.memorial_slug !== slug) {
        return err(409, "request_id_conflict", "This request was already used for a different dedication. Please try a new request.");
      }
      const count = (await db.prepare("SELECT COUNT(*) AS c FROM candles WHERE memorial_slug = ?").bind(slug).first()).c;
      const candle_url = slug === "community" ? `/light-a-virtual-candle/?candle=${encodeURIComponent(id)}` : `/m/${slug}/`;
      return json({ candle_id: count, rank: count, id, person: saved.person, message: saved.message, lit: true, lit_at: saved.created_at, count, candle_url }, 201);
    }    if (path === "/api/candles" && method === "GET") {
      const slug = url.searchParams.get("memorial") || url.searchParams.get("slug") || "";
      const rows = slug
        ? await db.prepare("SELECT id, person, message, memorial_slug, created_at FROM candles WHERE memorial_slug = ? ORDER BY created_at DESC LIMIT 60").bind(slug).all()
        : await db.prepare("SELECT id, person, message, memorial_slug, created_at FROM candles ORDER BY created_at DESC LIMIT 60").all();
      const count = slug
        ? (await db.prepare("SELECT COUNT(*) AS c FROM candles WHERE memorial_slug = ?").bind(slug).first()).c
        : (await db.prepare("SELECT COUNT(*) AS c FROM candles").first()).c;
      return json({
        count,
        total: count,
        candles: rows.results.map((r) => ({
          id: r.id,
          person: r.person,
          message: r.message,
          lit_at: r.created_at,
          memorial_slug: r.memorial_slug === "community" ? null : r.memorial_slug,
        })),
      });
    }    // ---------- guestbook ----------
    if (path === "/api/guestbook" && method === "POST") {
      await rateLimit(db, "guestbook", visitorKey(request), 60, 3600);
      const body = await readJson(request);
      const slug = String(body.memorial_slug || body.slug || "").slice(0, 80);
      const visitorName = String(body.visitor_name || body.name || "").trim().slice(0, 80);
      const condolence = String(body.condolence || body.message || "").trim().slice(0, 2000);
      if (!slug || !(await db.prepare("SELECT id FROM memorials WHERE slug = ?").bind(slug).first())) {
        return err(404, "not_found");
      }
      if (!visitorName || !condolence) return err(400, "invalid_message", "Add your name and a few words.");
      const id = nano("gb", 8);
      await db.prepare("INSERT INTO guestbook_messages (id, memorial_slug, visitor_name, condolence, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)")
        .bind(id, slug, visitorName, condolence, nowIso()).run();
      return json({ received: true, id, status: "pending" }, 201);
    }    if (path === "/api/guestbook" && method === "GET") {
      const slug = url.searchParams.get("memorial") || url.searchParams.get("slug") || "";
      if (!slug) return err(400, "missing_memorial");
      const rows = await db.prepare(
        "SELECT visitor_name, condolence, approved_at FROM guestbook_messages WHERE memorial_slug = ? AND status = 'approved' ORDER BY approved_at DESC LIMIT 100"
      ).bind(slug).all();
      return json({ messages: rows.results });
    }
    if (path === "/api/guestbook/pending" && method === "GET") {
      const slug = url.searchParams.get("memorial") || url.searchParams.get("slug") || "";
      const token = url.searchParams.get("token") || "";
      if (!slug) return err(400, "missing_memorial");
      const row = await db.prepare("SELECT * FROM memorials WHERE slug = ?").bind(slug).first();
      if (!row) return err(404, "not_found");
      if (!token || (await sha256Hex(token)) !== row.manage_token_hash) return err(403, "invalid_token");
      const rows = await db.prepare(
        "SELECT id, visitor_name, condolence, created_at FROM guestbook_messages WHERE memorial_slug = ? AND status = 'pending' ORDER BY created_at ASC LIMIT 100"
      ).bind(slug).all();
      return json({ messages: rows.results });
    }
    m = path.match(/^\/api\/guestbook\/([^/]+)\/approve$/);
    if (m && method === "POST") {
      const body = await readJson(request);
      const token = String(body.token || request.headers.get("x-manage-token") || "");
      const g = await db.prepare(
        "SELECT g.id AS gid, m.* FROM guestbook_messages g JOIN memorials m ON m.slug = g.memorial_slug WHERE g.id = ?"
      ).bind(decodeURIComponent(m[1])).first();
      if (!g) return err(404, "not_found");
      if (!token || (await sha256Hex(token)) !== g.manage_token_hash) return err(403, "invalid_token");
      await db.prepare("UPDATE guestbook_messages SET status = 'approved', approved_at = ? WHERE id = ? AND status = 'pending'")
        .bind(nowIso(), g.gid).run();
      return json({ approved: true });
    }    // ---------- AI obituary ----------
    if (path === "/api/ai/obituary" && method === "POST") {
      const session = await getSession(db, request);
      if (!session) return err(401, "auth_required", "Sign in to use cloud drafting — the on-device draft works without an account.");
      const pass = await passFor(db, session.user_email);
      if (!pass) return err(402, "plan_required", "Cloud drafting is part of the Tribute and Legacy passes. Your on-device draft above is free and stays yours.");
      if (!env.LLM_API_KEY) return err(503, "llm_api_key_missing", "Cloud obituary drafting is not connected yet");
      await rateLimit(db, "ai", session.user_email, 10, 3600);
      const cap = LIMITS[pass.tier].metered_units_per_month;
      const windowStart = new Date(new Date(pass.valid_until).getTime() - 31 * 864e5).toISOString();
      const cnt = await db.prepare(
        "INSERT INTO usage_counters (id, count, window_start) VALUES (?, 1, ?) " +
        "ON CONFLICT(id) DO UPDATE SET count = count + 1 RETURNING count"
      ).bind(`ai:${session.user_email}:${pass.valid_until}`, windowStart).first();
      if (cnt.count > cap) {
        return json({ error: "quota_exhausted", detail: `Your pass includes ${cap} cloud drafts in its 31 days — they are used. Buy the pass again to renew.`, resets_at: pass.valid_until }, 403);
      }
      const body = await readJson(request);
      const draft = await cloudObituary(env, body);
      return json(
        { draft, remaining: Math.max(0, cap - cnt.count), drafts_used: cnt.count, drafts_limit: cap },
        200,
        {
          "x-allowance-used": String(cnt.count),
          "x-allowance-limit": String(cap),
          "x-allowance-resets-at": pass.valid_until,
        },
      );
    }    return err(404, "not_found");
  } catch (e) {
    if (e instanceof RateLimitError) {
      return json({ error: "rate_limited", detail: "That is a few tries in a row — please wait a minute and try again." }, 429);
    }
    return json({ error: "internal_error", detail: String(e && e.message || e) }, 500);
  }
}


async function markPaid(db, order, providerRef, data, paidAmount) {
  const tier = TIERS[order.tier] || TIERS.tribute;
  const done = await db.prepare(
    "UPDATE orders SET status = 'paid', provider_ref = ?, checkout_session = ?, paid_at = ?, valid_until = ?, updated_at = ? WHERE id = ? AND status != 'paid'"
  ).bind(providerRef || null, data && data.sessionId ? data.sessionId : null, nowIso(),
    new Date(Date.now() + tier.pass_days * 864e5).toISOString(), nowIso(), order.id).run();
  // Checkout success — fired once per order, here where every completion path
  // (the payment webhook and the /api/pay/return check) lands, with the plan
  // the buyer actually paid for. Dormant until live payment keys exist: no
  // order reaches markPaid before a payment provider confirms it.
  if (done.meta && done.meta.changes) {
    await siteEvent(db, "checkout_completed", "/pricing/", {
      plan: order.tier,
      tier: order.tier,
      amount_usd: Number.isFinite(paidAmount) ? paidAmount : tier.price_usd,
    });
  }
}

async function signExport(keyHex, slug, kind, exp) {
  const key = await crypto.subtle.importKey("raw", hexToBytes(keyHex), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${slug}.${kind}.${exp}`));
  return hexBuf(new Uint8Array(sig)).slice(0, 32);
}

function hexToBytes(h) {
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function hexBuf(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function memorialCookieOk(request, row) {
  const cm = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)msk_${row.slug}=([a-f0-9]+)`));
  if (!cm || !row.password_hash) return false;
  const parts = row.password_hash.split("$");
  return cm[1] === parts[3];
}

async function photosFor(db, memorialId) {
  const rows = await db.prepare(
    "SELECT id, r2_key, width, height, position FROM memorial_photos WHERE memorial_id = ? ORDER BY position, created_at"
  ).bind(memorialId).all();
  return rows.results;
}

async function cloudObituary(env, body) {
  const a = body.answers || body;
  const base = (env.LLM_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
  const model = env.LLM_MODEL || "gemini-flash-latest";
  const prompt = [
    "Write a short, warm obituary notice (120-180 words) using ONLY these facts.",
    "Plain prose paragraphs, no headings, no bullet lists, no placeholders.",
    "",
    "Name: " + (a.name || "the deceased"),
    "Lifespan: " + (a.years || ""),
    "Hometown: " + (a.hometown || ""),
    "Family: " + (a.family || ""),
    "Work and interests: " + (a.work || ""),
    "Memories to draw on: " + (a.memories || ""),
    "Tone: " + (body.style || "warm and dignified"),
    "",
    "Do not invent facts. If a fact is missing, write around it.",
  ].join("\n");
  // Preferred model first; if Google answers 5xx/429 (high demand), fall back
  // to the lighter tier so a paid draft never dies on a provider hiccup.
  const models = [model, "gemini-flash-lite-latest"].filter((m, i, a) => a.indexOf(m) === i);
  let lastStatus = 0;
  for (const name of models) {
    const res = await fetch(base + "/models/" + encodeURIComponent(name) + ":generateContent", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.LLM_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 2500 },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p) => p.text || "").join("");
      return text.trim();
    }
    lastStatus = res.status;
    if (res.status !== 429 && res.status < 500) break;
  }
  throw new Error("llm_" + lastStatus);
}

function statusPage(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} — Everlight Memorial</title><style>body{font-family:Georgia,serif;background:#1f2830;color:#eef2f4;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:36rem;padding:2rem;line-height:1.6}h1{font-size:1.5rem}</style></head><body><main><h1>${title}</h1><p>${body}</p><p><a href="/" style="color:#e2a35c">Back to Everlight Memorial</a></p></main></body></html>`;
}
