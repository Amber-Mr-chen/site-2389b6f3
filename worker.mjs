// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable. The /api and /m routes are the site's own Worker code and are
// never mapped in the manifest, so they fail open by design.
const cspManifestCache = new WeakMap();

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - The owner's domain is the site's address (NEXT_PUBLIC_SITE_URL in
//   [env.production.vars]). The production Worker stays reachable on its
//   workers.dev host too, and that host answered 200 — a second, live copy
//   of every page that search engines could index and visitors could
//   bookmark or share (deploy refusal, 2026-12-05). In production, a
//   request on a workers.dev host that is not already the site's own host
//   is moved to the same path and query on NEXT_PUBLIC_SITE_URL with 301
//   for GET and HEAD, 308 for any other method (a webhook keeps its method
//   and body). The preview never redirects: QA measures the preview on its
//   workers.dev address and keeps it out of search with X-Robots-Tag
//   instead. A missing or unparsable NEXT_PUBLIC_SITE_URL, or a request
//   already on the site's own host, fails open: no redirect, no loop.
export function canonicalHostRedirectFor(requestUrl, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production") return null;
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  let siteUrl;
  try { siteUrl = new URL(String(env.NEXT_PUBLIC_SITE_URL ?? "")); } catch { return null; }
  const siteHost = siteUrl.hostname.toLowerCase();
  const host = url.hostname.toLowerCase();
  if (host === siteHost) return null;
  if (host !== "workers.dev" && !host.endsWith(".workers.dev")) return null;
  return siteUrl.origin + url.pathname + url.search;
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

// Shared finish: the transport and security headers every answer carries,
// pages, API JSON, memorial pages and redirects alike. Previews (any host
// that is not the production environment) keep every page and redirect out
// of search with X-Robots-Tag.
export function finalize(request, env, response, opts = {}) {
  const headers = new Headers(response.headers);
  if (opts.assets) {
    const cacheControl = cacheControlFor(new URL(request.url).pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12).
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
  }
  const preview = env.SHIPSITE_ENVIRONMENT === "preview";
  if (preview) headers.set("X-Robots-Tag", "noindex, nofollow");
  headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://pay.waffo.com`);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  if (!preview) headers.set("X-Frame-Options", "DENY");
  else headers.delete("X-Frame-Options");
  headers.set("Referrer-Policy", referrerPolicyFor(request.url));
  headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
  if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
  const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
  if (enforceScriptSrc && opts.assets && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
    const manifest = null; // resolved below, kept async-safe
  }
  return { headers, preview };
}

async function finalizeAssets(request, env, response) {
  const { headers, preview } = finalize(request, env, response, { assets: true });
  const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
  if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
    const manifest = await loadCspManifest(env, request.url);
    // Unknown paths serve the exported 404 page, so its hashes are the
    // right ones for every 404 response regardless of the requested path.
    const routeKey = response.status === 404 ? "/404" : cspRouteKey(new URL(request.url).pathname);
    const hashes = manifest?.routes?.[routeKey];
    if (Array.isArray(hashes)) {
      const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
      const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`)].join(" ");
      headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
    } else if (manifest) {
      console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
    }
  }
  void preview;
  const status = permanentRedirectStatus(response.status);
  return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
}

export default {
  async fetch(request, env) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) {
      const headers = new Headers({ Location: secureUrl, "Cache-Control": "public, max-age=3600" });
      if (env.SHIPSITE_ENVIRONMENT === "preview") headers.set("X-Robots-Tag", "noindex, nofollow");
      return new Response(null, { status: httpsRedirectStatus(request.method), headers });
    }
    const canonicalUrl = canonicalHostRedirectFor(request.url, env);
    if (canonicalUrl) {
      const headers = new Headers({ Location: canonicalUrl, "Cache-Control": "public, max-age=3600" });
      return new Response(null, { status: httpsRedirectStatus(request.method), headers });
    }
    const { pathname } = new URL(request.url);
    // The site's own API and its memorial pages: served by the Worker from
    // D1/R2 (backend/api.mjs, backend/page-m.mjs), never by the asset layer.
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      const { ensureSchema } = await import("./backend/core.mjs");
      // A transient D1 failure during the bootstrap must never turn a route
      // that needs no database (sign-in start, pay status) into a 500: log
      // and serve the route; one that touches the DB answers its own error.
      try {
        await ensureSchema(env.DB);
      } catch (error) {
        console.error("schema bootstrap failed; serving the route without it:", error);
      }
      const { handleApi } = await import("./backend/api.mjs");
      const { headers, preview } = finalize(request, env, new Response(null, { status: 200 }));
      const response = await handleApi(request, env);
      const merged = new Headers(response.headers);
      for (const [key, value] of headers) {
        if (!merged.has(key) && key !== "Content-Type") merged.set(key, value);
      }
      void preview;
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers: merged });
    }
    // Only the three published fictional examples are static. Keep all family and editor routes dynamic.
    const staticExample = /^\/m\/(?:margaret-ellis|peter-lawton|barney)\/?$/.test(pathname);
    if (!staticExample && (pathname === "/m" || pathname.startsWith("/m/"))) {
      const { ensureSchema } = await import("./backend/core.mjs");
      await ensureSchema(env.DB);
      const { handleMemorialRoute } = await import("./backend/page-m.mjs");
      const { headers } = finalize(request, env, new Response(null, { status: 200 }));
      const response = await handleMemorialRoute(request, env);
      const merged = new Headers(response.headers);
      for (const [key, value] of headers) {
        if (!merged.has(key) && key !== "Content-Type" && key !== "Content-Security-Policy") merged.set(key, value);
      }
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers: merged });
    }
    // Browsers request /favicon.ico directly (console error seen on /m/{slug}
    // memorial pages); the site's candle icon ships as /favicon.svg, so serve
    // the same bytes here instead of a 404.
    if (pathname === "/favicon.ico") {
      const svg = await env.ASSETS.fetch(new URL("/favicon.svg", request.url));
      const response = new Response(svg.status === 200 ? svg.body : null, {
        status: svg.status === 200 ? 200 : 404,
        headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
      });
      return finalizeAssets(request, env, response);
    }
    const response = await env.ASSETS.fetch(request);
    return finalizeAssets(request, env, response);
  },
};
