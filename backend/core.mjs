// Shared helpers for Online Memorial's Worker: responses, ids, hashing, rate limits.
// The Worker is this site's own code; every /api route and /m/ page lives here.

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });

export const html = (body, status = 200, headers = {}) =>
  new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });

export const redirect = (location, status = 302, headers = {}) =>
  new Response(null, { status, headers: { location, "cache-control": "no-store", ...headers } });

export const nowIso = () => new Date().toISOString();

const bufToHex = (buf) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export const hex = (bytes) => bufToHex(crypto.getRandomValues(new Uint8Array(bytes)));

export const nano = (prefix, bytes = 6) => `${prefix}_${hex(bytes)}`;

export const sha256Hex = async (text) =>
  bufToHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));

export const hmacHex = async (keyText, message) => {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(keyText),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return bufToHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
};

// Password hashing (PBKDF2-SHA256, 120k iterations) for optional family passwords.
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await pbkdf2(password, salt, 120000);
  return `pbkdf2$120000$${bufToHex(salt)}$${bufToHex(key)}`;
}

export async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith("pbkdf2$")) return false;
  const [, iters, saltHex, expected] = stored.split("$");
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const key = await pbkdf2(password, salt, Number(iters));
  return bufToHex(key) === expected;
}

async function pbkdf2(password, salt, iterations) {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    base,
    256,
  );
}

export const slugify = (name) =>
  (name || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "memorial";

// Who is visiting: QA marks its own visits; everyone else falls back to their IP.
export const visitorKey = (request) =>
  request.headers.get("x-shipsite-qa-visit") ||
  request.headers.get("cf-connecting-ip") ||
  "unknown";

export class RateLimitError extends Error {
  constructor(limit, windowSeconds) {
    super("rate_limited");
    this.limit = limit;
    this.windowSeconds = windowSeconds;
  }
}

// Fixed-window counter in D1. Throws RateLimitError once past the limit.
export async function rateLimit(db, scope, key, limit, windowSeconds) {
  const winMs = windowSeconds * 1000;
  const winStart = Math.floor(Date.now() / winMs) * winMs;
  const id = `${scope}:${key}:${winStart}`;
  const row = await db
    .prepare(
      `INSERT INTO usage_counters (id, count, window_start, expires_at)
       VALUES (?, 1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(id, new Date(winStart).toISOString(), new Date(Date.now() + winMs * 2).toISOString())
    .first();
  if (row && row.count > limit) throw new RateLimitError(limit, windowSeconds);
  return row ? row.count : 1;
}

// ---- sessions (Google sign-in). The cookie token's SHA-256 is stored, never the token. ----

export const SESSION_COOKIE = "shipsite_session";
const SESSION_DAYS = 30;

export function parseCookies(request) {
  const out = {};
  const raw = request.headers.get("cookie");
  if (!raw) return out;
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export const cookieHeader = (name, value, maxAgeSeconds, httpOnly = true) =>
  `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${
    httpOnly ? "; HttpOnly" : ""
  }${maxAgeSeconds === 0 ? "" : "; Secure"}`;

export async function getSession(request, db) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT id, token_hash, user_sub, user_email, visitor_id, created_at, expires_at
       FROM shipsite_sessions WHERE token_hash = ? AND expires_at > ?`,
    )
    .bind(tokenHash, nowIso())
    .first();
  return row ? { id: row.id, sub: row.user_sub, email: row.user_email, visitorId: row.visitor_id } : null;
}

export async function createSession(db, { sub, email, visitorId }) {
  const token = hex(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
  await db
    .prepare(
      `INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, visitor_id, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(nano("sess", 6), await sha256Hex(token), sub || null, email, visitorId || null, nowIso(), expiresAt)
    .run();
  return { token, expiresAt };
}

export async function destroySession(request, db) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return;
  await db.prepare(`DELETE FROM shipsite_sessions WHERE token_hash = ?`).bind(await sha256Hex(token)).run();
}

// The buyer's paid pass: the newest paid order that has not expired.
export async function passFor(db, email) {
  if (!email) return null;
  const row = await db
    .prepare(
      `SELECT tier, valid_until FROM orders
       WHERE account_email = ? AND status = 'paid' AND valid_until > ?
       ORDER BY created_at DESC LIMIT 1`,
    )
    .bind(email, nowIso())
    .first();
  return row ? { tier: row.tier, validUntil: row.valid_until } : null;
}

// A browser navigation wants a page, not a JSON answer.
export function wantsHtml(request) {
  const mode = request.headers.get("sec-fetch-mode");
  if (mode === "navigate") return true;
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html") && !accept.includes("application/json") && accept.includes("html");
}

export function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// --- helpers the API router uses (added to match backend/api.mjs imports) ---
export const pbkdf2Hash = hashPassword;
export const pbkdf2Verify = verifyPassword;

export async function readJson(request) {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

// Keep a ?return= target inside this site: a path starting with "/", no scheme, no host.
export function secureOrigin(url, target) {
  let t = String(target || "/");
  if (!t.startsWith("/") || t.startsWith("//") || t.includes("://")) t = "/";
  return url.origin + t;
}

// Parse image dimensions straight from the bytes (JPEG SOF, PNG IHDR, WebP VP8/VP8L/VP8X).
export function parseImageSize(b) {
  try {
    if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
      return { width: (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, height: (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0 };
    }
    if (b.length > 12 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
      const fourcc = String.fromCharCode(b[12], b[13], b[14], b[15]);
      if (fourcc === "VP8 " && b.length > 30) {
        return { width: ((b[26] | b[27] << 8) & 0x3fff), height: ((b[28] | b[29] << 8) & 0x3fff) };
      }
      if (fourcc === "VP8L" && b.length > 25) {
        const n = b[21] | b[22] << 8 | b[23] << 16 | b[24] << 24;
        return { width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1 };
      }
      if (fourcc === "VP8X" && b.length > 30) {
        return { width: (b[24] | b[25] << 8 | b[26] << 16) + 1, height: (b[27] | b[28] << 8 | b[29] << 16) + 1 };
      }
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        const len = (b[i + 2] << 8) | b[i + 3];
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
        }
        i += 2 + len;
      }
    }
  } catch {}
  return null;
}

// The schema the Worker itself bootstraps. A fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands and every route would 500 on "no such table". The
// statements mirror migrations/0001-0003 and the example seed of 0004; real
// environments also receive them through `wrangler d1 migrations apply`, and
// every seed is INSERT OR IGNORE so this stays a no-op there.

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs

// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs
const SCHEMA_STATEMENTS = [
  "CREATE TABLE IF NOT EXISTS memorials (\n  id TEXT PRIMARY KEY,\n  slug TEXT NOT NULL UNIQUE,\n  name TEXT NOT NULL,\n  birth_date TEXT NOT NULL,\n  death_date TEXT NOT NULL,\n  story TEXT NOT NULL DEFAULT '',\n  service TEXT NOT NULL DEFAULT '',\n  privacy TEXT NOT NULL DEFAULT 'public',\n  password_hash TEXT,\n  manage_token_hash TEXT NOT NULL,\n  owner_email TEXT,\n  created_at TEXT NOT NULL,\n  updated_at TEXT NOT NULL\n);",
  "CREATE TABLE IF NOT EXISTS memorial_photos (\n  id TEXT PRIMARY KEY,\n  memorial_id TEXT NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,\n  r2_key TEXT NOT NULL,\n  width INTEGER,\n  height INTEGER,\n  position INTEGER NOT NULL DEFAULT 0,\n  created_at TEXT NOT NULL\n);",
  "CREATE INDEX IF NOT EXISTS idx_photos_memorial ON memorial_photos(memorial_id, position);",
  "CREATE TABLE IF NOT EXISTS candles (\n  id TEXT PRIMARY KEY,\n  memorial_slug TEXT NOT NULL,\n  person TEXT NOT NULL,\n  message TEXT NOT NULL DEFAULT '',\n  created_at TEXT NOT NULL\n);",
  "CREATE INDEX IF NOT EXISTS idx_candles_slug ON candles(memorial_slug, created_at);",
  "CREATE TABLE IF NOT EXISTS guestbook_messages (\n  id TEXT PRIMARY KEY,\n  memorial_slug TEXT NOT NULL,\n  visitor_name TEXT NOT NULL,\n  condolence TEXT NOT NULL,\n  status TEXT NOT NULL DEFAULT 'pending',\n  approved_at TEXT,\n  created_at TEXT NOT NULL\n);",
  "CREATE INDEX IF NOT EXISTS idx_guestbook_slug ON guestbook_messages(memorial_slug, status, created_at);",
  "CREATE TABLE IF NOT EXISTS accounts (\n  id TEXT PRIMARY KEY,\n  email TEXT NOT NULL UNIQUE,\n  google_sub TEXT UNIQUE,\n  created_at TEXT NOT NULL\n);",
  "CREATE TABLE IF NOT EXISTS shipsite_sessions (\n  id TEXT PRIMARY KEY,\n  token_hash TEXT NOT NULL UNIQUE,\n  user_sub TEXT,\n  user_email TEXT,\n  visitor_id TEXT,\n  created_at TEXT NOT NULL,\n  expires_at TEXT NOT NULL\n);",
  "CREATE TABLE IF NOT EXISTS orders (\n  id TEXT PRIMARY KEY,\n  provider TEXT NOT NULL DEFAULT 'waffo',\n  provider_ref TEXT UNIQUE,\n  account_email TEXT NOT NULL,\n  tier TEXT NOT NULL,\n  amount_usd REAL NOT NULL,\n  status TEXT NOT NULL DEFAULT 'pending',\n  memorial_slug TEXT,\n  created_at TEXT NOT NULL,\n  updated_at TEXT NOT NULL\n);",
  "CREATE TABLE IF NOT EXISTS usage_counters (\n  id TEXT PRIMARY KEY,\n  count INTEGER NOT NULL DEFAULT 0,\n  window_start TEXT NOT NULL\n);",
  "CREATE TABLE IF NOT EXISTS shipsite_contact_messages (\n  id TEXT PRIMARY KEY,\n  path TEXT,\n  payload TEXT,\n  created_at TEXT NOT NULL\n);",
  "CREATE TABLE IF NOT EXISTS shipsite_events (\n  id TEXT PRIMARY KEY,\n  name TEXT,\n  path TEXT,\n  props TEXT,\n  occurred_at TEXT,\n  sid TEXT\n);",
  "CREATE INDEX IF NOT EXISTS idx_events_name_time ON shipsite_events(name, occurred_at);",
  "INSERT OR IGNORE INTO memorials (id, slug, name, birth_date, death_date, story, service, privacy, password_hash, manage_token_hash, owner_email, created_at, updated_at)\nVALUES (\n  'mem_seed_margaret', 'margaret-ellis', 'Margaret Anne Ellis',\n  '2 April 1941', '30 November 2024',\n  'Margaret grew up in Harrogate, the middle of five children, and taught primary school in the same classroom for thirty-one years. Former pupils remember the recorder club, the guaranteed match on her desk, and the way she learned every name before the first morning ended. She kept the village choir together for three decades and sang alto until the last winter. She is survived by her husband Alan, her children Ruth and Tom, and four grandchildren who all learned to bake with her.',\n  'A service of thanksgiving was held on Friday 13 December at St Cuthbert''s, Harrogate, followed by burial in the churchyard. Donations in Margaret''s name went to the village library.',\n  'public', NULL, 'd0220a3ebf296a2d0e1dadbe2e62271f8396c4a1afc4402bff5053049ba26c37', NULL, '2026-12-01T09:00:00.000Z', '2026-12-01T09:00:00.000Z'\n);",
  "INSERT OR IGNORE INTO candles (id, memorial_slug, person, message, created_at) VALUES\n  ('cnd_seed_1', 'margaret-ellis', 'Ruth', 'For Mum, with all our love.', '2026-12-01T10:00:00.000Z'),\n  ('cnd_seed_2', 'margaret-ellis', 'Tom', 'Every choir practice, every cake sale - thank you for everything.', '2026-12-01T11:30:00.000Z'),\n  ('cnd_seed_3', 'margaret-ellis', 'Class 4B, 1998', 'You taught us to sing. We still do.', '2026-12-02T08:15:00.000Z');",
  "INSERT OR IGNORE INTO guestbook_messages (id, memorial_slug, visitor_name, condolence, status, approved_at, created_at) VALUES\n  ('gb_seed_1', 'margaret-ellis', 'Cousin Ruth', 'You taught me to fish and to sing. The summers at the beck will stay with me always.', 'approved', '2026-12-01T12:00:00.000Z', '2026-12-01T11:00:00.000Z'),\n  ('gb_seed_2', 'margaret-ellis', 'Alan', 'Sixty years, and I would choose every one of them again.', 'approved', '2026-12-01T15:00:00.000Z', '2026-12-01T14:30:00.000Z');",
  "ALTER TABLE usage_counters ADD COLUMN expires_at TEXT;",
  "INSERT OR IGNORE INTO memorials (id, slug, name, birth_date, death_date, story, service, privacy, password_hash, manage_token_hash, owner_email, created_at, updated_at) VALUES\n  ('mem_seed_peter', 'peter-lawton', 'Peter James Lawton',\n  '12 June 1954', '8 September 2025',\n  'Peter ran the boatyard on the Ouse for thirty years and could name every hull he ever patched. He met James at a night class in 2003; they kept an allotment together from the following spring, and the leeks Peter grew took a ribbon at the town show four years running. Saturday mornings belonged to the workshop, where anything brought in broken left working, usually with a better hinge than it started with. He is survived by James, his sister Christine, and a workshop of half-finished projects his nephews have promised to finish.',\n  'A gathering to remember Peter was held at the boatyard on Saturday 27 September; the yard''s gate was left open all afternoon, exactly as he asked.',\n  'public', NULL, '5b1f09c47a3d5e8d2c6b0a9f1e4d7c8a3b6d9e2f5a8c1b4d7e0f3a6c9b2d5e8f1', NULL, '2026-12-02T09:00:00.000Z', '2026-12-02T09:00:00.000Z'),\n  ('mem_seed_barney', 'barney', 'Barney',\n  'March 2008', 'October 2024',\n  'Barney was a golden retriever who greeted the school bus at the end of the drive every afternoon for eleven years, rain or snow, and was once photographed asleep in the lost-property box he had climbed into at the fete. He knew the sound of the lead drawer from three rooms away and could find a dropped chip under any table ever built. His morning walk around the common took forty minutes, whatever the weather, because every bench had to be inspected. He is survived by the Hartley family, one chewed football, and a whole street that still looks for him at four o''clock.',\n  'Barney was laid to rest under the walnut tree at the bottom of the garden. The family asks that donations go to the local animal shelter he came from.',\n  'public', NULL, '9d3e7a1c4f6b8d0a2c4e6f8a0b2d4f6a8c0e2f4a6b8d0c2e4a6f8b0d2e4a6c8e0', NULL, '2026-12-02T09:30:00.000Z', '2026-12-02T09:30:00.000Z');",
  "INSERT OR IGNORE INTO candles (id, memorial_slug, person, message, created_at) VALUES\n  ('cnd_seed_p1', 'peter-lawton', 'James', 'Twenty-two years of Saturday mornings. The workshop light stays on.', '2026-12-02T10:00:00.000Z'),\n  ('cnd_seed_p2', 'peter-lawton', 'Christine', 'My big brother, the fixer of everything.', '2026-12-02T12:00:00.000Z'),\n  ('cnd_seed_b1', 'barney', 'The Hartley family', 'Best boy on the common. The bus stop is not the same.', '2026-12-02T10:30:00.000Z');",
];

let schemaReady = null;

// SQLite has no ADD COLUMN IF NOT EXISTS and a D1 batch is atomic: one
// duplicate-column failure aborts the whole bootstrap and every /api route
// then 500s with "error code: 1101" — that outage hit every database where
// migration 0005 had already applied. CREATE/INDEX/INSERT statements are
// idempotent and stay in the batch; each ALTER runs alone, only when its
// column is genuinely missing. Deliberately written without \s escapes:
// this text passes through a template literal, where a single backslash-s
// collapses to "s" and the pattern never matches again.
const ALTER_RE = /^ALTER TABLE ([A-Za-z_][A-Za-z0-9_]*) ADD COLUMN ([A-Za-z_][A-Za-z0-9_]*)/i;

export function ensureSchema(db) {
  if (!db) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = (async () => {
      const plain = SCHEMA_STATEMENTS.filter((sql) => !ALTER_RE.test(sql));
      await db.batch(plain.map((sql) => db.prepare(sql)));
      for (const sql of SCHEMA_STATEMENTS) {
        const m = sql.match(ALTER_RE);
        if (!m) continue;
        const cols = await db.prepare("SELECT name FROM pragma_table_info(?)").bind(m[1]).all();
        if (!(cols.results ?? []).some((r) => r.name === m[2])) await db.prepare(sql).run();
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}
