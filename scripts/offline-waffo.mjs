// Offline verification of the real payment handlers (backend/api.mjs) with
// isolated storage, fixture keys and networking disabled. Never touches the
// network, the preview or production, and never starts a real checkout.
//
//   node scripts/offline-waffo.mjs
//
// Verifies, on the handlers QA will hold the live site to:
//   - callback signatures (valid, wrong key, replay outside tolerance)
//   - order ownership (signed-out checkout, buyer binding, unknown order)
//   - amount and currency checks (mismatched callbacks stay ungranted)
//   - entitlement (pass granted to the buyer only, revoked on refund)
//   - duplicate delivery (one grant, one purchase event, one completion event)
import { createHash, createSign, generateKeyPairSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

// ---- networking disabled: any provider call fails loudly -------------------
globalThis.fetch = async () => {
  throw new Error("NETWORKING DISABLED in offline-waffo test");
};

const { handleApi } = await import("../backend/api.mjs");

// ---- fixture keys (never real ones) ----------------------------------------
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const otherKey = generateKeyPairSync("rsa", { modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" } }).privateKey;
process.env.WAFFO_WEBHOOK_PUBLIC_KEY = publicKey;

const sha256Hex = (s) => createHash("sha256").update(s).digest("hex");
const nowIso = () => new Date().toISOString();

// ---- isolated storage: a fresh D1-shaped database per run -------------------
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("migrations/0003_create_accounts.sql", "utf8"));
db.exec(readFileSync("migrations/0008_order_pass_columns.sql", "utf8"));
const storage = {
  prepare(sql) {
    const stmt = db.prepare(sql);
    return {
      bind: (...args) => ({
        first: async () => stmt.get(...args) ?? null,
        all: async () => ({ results: stmt.all(...args) }),
        run: async () => {
          const info = stmt.run(...args);
          return { success: true, meta: { changes: info.changes } };
        },
      }),
    };
  },
};

const env = {
  DB: storage,
  SHIPSITE_ENVIRONMENT: "production",
  SHIPSITE_PROJECT_ID: "prj_b30ba5bf-01c",
  WAFFO_STORE_ID: "STO_offline_fixture",
  WAFFO_PRODUCT_TRIBUTE: "PROD_offline_tribute",
  WAFFO_PRODUCT_LEGACY: "PROD_offline_legacy",
  PAYMENT_MERCHANT_ID: "MER_OfflineFixtureMerchant",
  PAYMENT_PRIVATE_KEY: privateKey,
};
const ctx = { waitUntil() {} };

// ---- seed: one session per buyer, three pending orders ---------------------
const TOKEN_A = "aa".repeat(32);
db.prepare(
  "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)"
).run("ses_a", sha256Hex(TOKEN_A), "sub_alice", "alice@example.com", nowIso(), new Date(Date.now() + 864e5).toISOString());
db.prepare(
  "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)"
).run("ses_b", sha256Hex("bb".repeat(32)), "sub_bob", "bob@example.com", nowIso(), new Date(Date.now() + 864e5).toISOString());
for (const [id, email, tier, amount] of [
  ["ord_alice_tribute", "alice@example.com", "tribute", 19],
  ["ord_bob_legacy", "bob@example.com", "legacy", 49],
  ["ord_alice_second", "alice@example.com", "tribute", 19],
]) {
  db.prepare(
    "INSERT INTO orders (id, provider, account_email, tier, amount_usd, status, created_at, updated_at) VALUES (?, 'waffo', ?, ?, ?, 'pending', ?, ?)"
  ).run(id, email, tier, amount, nowIso(), nowIso());
}

// ---- helpers ---------------------------------------------------------------
const req = (path, init = {}) => new Request("https://onlinememorial.shop" + path, init);
const get = (path, cookie) => req(path, { headers: cookie ? { cookie } : {} });
const post = (path, body, headers = {}) =>
  req(path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body });

function sign(payload, key, timestamp = String(Date.now())) {
  const v1 = createSign("RSA-SHA256").update(`${timestamp}.${payload}`).sign(key, "base64");
  return `t=${timestamp},v1=${v1}`;
}
const orderCompleted = (order) => JSON.stringify({
  type: "order.completed",
  data: {
    orderId: `wfo_${order}`,
    orderMerchantExternalId: order,
    chargedAmount: 19,
    currency: "USD",
  },
});
const refund = (order) => JSON.stringify({
  type: "refund.succeeded",
  data: { orderMerchantExternalId: order, refundId: `rf_${order}` },
});
const orderRow = (id) => storage.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first();
const eventCount = (name) =>
  storage.prepare("SELECT count(*) AS n FROM shipsite_events WHERE name = ?").bind(name).first().then((r) => r.n);
const passes = async (email) => storage.prepare(
  "SELECT tier, valid_until, amount_usd, status FROM orders WHERE account_email = ? AND status = 'paid' AND valid_until > ?"
).bind(email, nowIso()).all();

let failed = 0;
async function check(name, run) {
  try {
    await run();
    console.log("ok   " + name);
  } catch (e) {
    failed++;
    console.log("FAIL " + name + " — " + (e && e.message));
  }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg || "assertion failed"); };
const assertStatus = async (res, code) => {
  if (res.status !== code) {
    let body = "";
    try { body = (await res.clone().text()).slice(0, 400); } catch {}
    throw new Error("status " + res.status + " body: " + body);
  }
};

// ---- 1. status reports the project and the products checkout charges -------
await check("status: keysBound true, mode live, project and products reported", async () => {
  const res = await handleApi(get("/api/pay/status"), env, ctx);
  await assertStatus(res, 200);
  const body = await res.json();
  assert(body.keysBound === true, "keysBound " + body.keysBound);
  assert(body.mode === "live", "mode " + body.mode);
  assert(body.project === "prj_b30ba5bf-01c", "project " + body.project);
  assert(body.products && body.products.tribute === env.WAFFO_PRODUCT_TRIBUTE &&
    body.products.legacy === env.WAFFO_PRODUCT_LEGACY, "products " + JSON.stringify(body.products));
});

// ---- 2. a signed-out checkout only sends the visitor to sign in ------------
await check("checkout signed out: 401 auth_required, no order created", async () => {
  const res = await handleApi(get("/api/pay/checkout?plan=tribute"), env, ctx);
  await assertStatus(res, 401);
  const body = await res.json();
  assert(body.error === "auth_required", "error " + body.error);
  const n = await storage.prepare("SELECT count(*) AS n FROM orders").bind().first();
  assert(n.n === 3, "orders grew to " + n.n);
});

// ---- 3. checkout with a session: no provider call can leave (network off) --
await check("checkout with session: provider unreachable -> 502, order failed, nothing charged", async () => {
  const res = await handleApi(get("/api/pay/checkout?plan=legacy", "shipsite_session=" + TOKEN_A), env, ctx);
  await assertStatus(res, 502);
  const n = await storage.prepare("SELECT count(*) AS n FROM orders WHERE status = 'failed'").bind().first();
  assert(n.n === 1, "failed orders " + n.n);
  const paid = await storage.prepare("SELECT count(*) AS n FROM orders WHERE status = 'paid'").bind().first();
  assert(paid.n === 0, "a paid order appeared without a provider");
});

// ---- 4. valid signed callback grants the buyer's own order ----------------
await check("webhook valid signature + amount + currency: order paid, entitlement granted", async () => {
  const payload = orderCompleted("ord_alice_tribute");
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey) }), env, ctx);
  await assertStatus(res, 200);
  const row = await orderRow("ord_alice_tribute");
  assert(row.status === "paid", "order status " + row.status);
  assert(row.provider_ref === "wfo_ord_alice_tribute", "provider_ref " + row.provider_ref);
  assert(row.valid_until > nowIso(), "valid_until not set");
  const mine = await passes("alice@example.com");
  assert(mine.results.length === 1 && mine.results[0].tier === "tribute", "pass " + JSON.stringify(mine));
  const theirs = await passes("bob@example.com");
  assert(theirs.results.length === 0, "entitlement leaked to another buyer");
  assert((await eventCount("purchase")) === 1, "purchase events " + (await eventCount("purchase")));
  const done = await storage.prepare(
    "SELECT props FROM shipsite_events WHERE name = 'checkout_completed'").bind().all();
  assert(done.results.length === 1, "checkout_completed events " + done.results.length);
  const props = JSON.parse(done.results[0].props);
  assert(props.amount_usd === 19 && props.tier === "tribute", "event props " + done.results[0].props);
});

// ---- 5. duplicate delivery grants once ------------------------------------
await check("duplicate delivery: still paid, no second grant or event", async () => {
  const payload = orderCompleted("ord_alice_tribute");
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey) }), env, ctx);
  await assertStatus(res, 200);
  const row = await orderRow("ord_alice_tribute");
  assert(row.status === "paid", "order status " + row.status);
  assert((await eventCount("purchase")) === 1, "purchase events " + (await eventCount("purchase")));
  const done = await storage.prepare("SELECT count(*) AS n FROM shipsite_events WHERE name = 'checkout_completed'").bind().first();
  assert(done.n === 1, "checkout_completed events " + done.n);
});

// ---- 6. amount and currency mismatches stay ungranted ---------------------
await check("webhook amount mismatch: order stays pending, no entitlement", async () => {
  const payload = JSON.stringify({ type: "order.completed",
    data: { orderId: "wfo_x", orderMerchantExternalId: "ord_bob_legacy", chargedAmount: 9, currency: "USD" } });
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey) }), env, ctx);
  await assertStatus(res, 200);
  const row = await orderRow("ord_bob_legacy");
  assert(row.status === "pending", "order status " + row.status);
  assert((await passes("bob@example.com")).results.length === 0, "bob got a pass");
});
await check("webhook currency mismatch: order stays pending, no entitlement", async () => {
  const payload = JSON.stringify({ type: "order.completed",
    data: { orderId: "wfo_x", orderMerchantExternalId: "ord_bob_legacy", chargedAmount: 49, currency: "EUR" } });
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey) }), env, ctx);
  const row = await orderRow("ord_bob_legacy");
  assert(row.status === "pending", "order status " + row.status);
});

// ---- 7. unknown order reference: acknowledged, nothing granted ------------
await check("webhook unknown order ref: ok, no order touched", async () => {
  const payload = orderCompleted("ord_missing");
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey) }), env, ctx);
  await assertStatus(res, 200);
  const paid = await storage.prepare("SELECT count(*) AS n FROM orders WHERE status = 'paid'").bind().first();
  assert(paid.n === 1, "paid orders " + paid.n);
});

// ---- 8. signatures: wrong key and replay are refused ----------------------
await check("webhook wrong signing key: 400 invalid_signature", async () => {
  const payload = orderCompleted("ord_alice_second");
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, otherKey) }), env, ctx);
  await assertStatus(res, 400);
  const body = await res.json();
  assert(body.error === "invalid_signature", "error " + body.error);
  assert((await orderRow("ord_alice_second")).status === "pending", "order was granted with a wrong key");
});
await check("webhook replay outside timestamp tolerance: 400", async () => {
  const payload = orderCompleted("ord_alice_second");
  const stale = String(Math.floor(Date.now() / 1000) - 601);
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey, stale) }), env, ctx);
  await assertStatus(res, 400);
  assert((await orderRow("ord_alice_second")).status === "pending", "stale replay was granted");
});

// ---- 9. refund revokes the entitlement ------------------------------------
await check("refund callback: order refunded, entitlement revoked", async () => {
  const payload = refund("ord_alice_tribute");
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey) }), env, ctx);
  await assertStatus(res, 200);
  const row = await orderRow("ord_alice_tribute");
  assert(row.status === "refunded", "order status " + row.status);
  assert(row.valid_until == null, "valid_until " + row.valid_until);
  assert((await passes("alice@example.com")).results.length === 0, "alice kept her pass after refund");
});
await check("duplicate refund callback: idempotent, no error", async () => {
  const payload = refund("ord_alice_tribute");
  const res = await handleApi(
    post("/api/pay/webhook", payload, { "x-waffo-signature": sign(payload, privateKey) }), env, ctx);
  await assertStatus(res, 200);
  assert((await orderRow("ord_alice_tribute")).status === "refunded", "order status changed");
});

// ---- 10. the return path: paid order lands on the site, pending waits -----
await check("return for a paid order: redirects into the site with the buyer cookie", async () => {
  // re-grant via a valid callback so the return path has something settled
  const grant = orderCompleted("ord_alice_second");
  await handleApi(post("/api/pay/webhook", grant, { "x-waffo-signature": sign(grant, privateKey) }), env, ctx);
  const res = await handleApi(get("/api/pay/return?order=ord_alice_second"), env, ctx);
  await assertStatus(res, 302);
  assert((res.headers.get("location") || "").startsWith("/?paid=1"), "location " + res.headers.get("location"));
  assert((res.headers.get("set-cookie") || "").includes("shipsite_buyer=ord_alice_second"), "buyer cookie missing");
});
await check("return for an unverified order: stays on pricing, nothing granted", async () => {
  const res = await handleApi(get("/api/pay/return?order=ord_bob_legacy"), env, ctx);
  await assertStatus(res, 302);
  assert((res.headers.get("location") || "").startsWith("/pricing/?status=pending"), "location " + res.headers.get("location"));
});
await check("return with an unknown reference: pricing, unknown status", async () => {
  const res = await handleApi(get("/api/pay/return?order=ord_nope"), env, ctx);
  await assertStatus(res, 302);
  assert((res.headers.get("location") || "").startsWith("/pricing/?status=unknown"), "location " + res.headers.get("location"));
});

// ---- 11. free access untouched --------------------------------------------
await check("plan endpoint signed out: free plan listed, paid false", async () => {
  const res = await handleApi(get("/api/pay/plan"), env, ctx);
  await assertStatus(res, 200);
  const body = await res.json();
  assert(body.paid === false, "paid " + body.paid);
  assert(body.plans && body.plans.free && body.plans.free.price_usd === 0, "free plan missing");
  assert(body.plans.tribute.price_usd === 19 && body.plans.legacy.price_usd === 49, "tier prices changed");
});

console.log(failed ? `\n${failed} check(s) FAILED` : "\nall offline-waffo checks passed");
process.exit(failed ? 1 : 0);
