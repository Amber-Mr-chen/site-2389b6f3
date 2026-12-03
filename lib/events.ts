// The site's own event plane (client side). One helper every interactive
// component imports: it fans the event out to whatever analytics the site's
// config connected (gtag / plausible / clarity) and POSTs the same event to
// this site's own Worker (POST /api/_site/events) as a fallback record.
//
// Privacy follows lib/site-config.json → runtimePrivacy.analytics:
//   "aggregate"  — a session-scoped anonymous id, never persisted
//   "logged_out" — a first-party anonymous id in localStorage
//   "full"       — the signed-in user id joins the event when present
// The id lives in localStorage under "shipsite_sid" only in the logged_out
// and full modes; aggregate reads it from sessionStorage, so a closed tab
// forgets it.

type EventPayload = {
  name: string;
  props?: Record<string, string | number | boolean | null | undefined>;
};

type StoredEvent = EventPayload & {
  sid: string | null;
  attempt_id: string;
  page_path: string;
  ts: string;
};

declare global {
  interface Window {
    __shipsiteEvents?: StoredEvent[];
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    plausible?: (name: string, options?: { props?: Record<string, unknown> }) => void;
    clarity?: (action: string, name: string) => void;
  }
}

const MODE_AGGREGATE = "aggregate";

let attempt: string | null = null;

/** One id per page load, used to tie a visitor's events on this page together. */
export function attemptId(): string {
  if (!attempt) {
    attempt =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
  return attempt;
}

function analyticsMode(): string {
  if (typeof document === "undefined") return MODE_AGGREGATE;
  const mode = document.documentElement.dataset.analyticsMode;
  return mode || MODE_AGGREGATE;
}

function sessionId(): string | null {
  if (typeof window === "undefined") return null;
  const key = "shipsite_sid";
  const mode = analyticsMode();
  const store = mode === MODE_AGGREGATE ? window.sessionStorage : window.localStorage;
  try {
    const existing = store.getItem(key);
    if (existing) return existing;
    const fresh =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    store.setItem(key, fresh);
    return fresh;
  } catch {
    return null;
  }
}

function pushToAnalytics(name: string, props: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    window.__shipsiteEvents = window.__shipsiteEvents || [];
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...props });
    if (typeof window.gtag === "function") window.gtag("event", name, props);
    if (typeof window.plausible === "function") window.plausible(name, { props });
    if (typeof window.clarity === "function") window.clarity("event", name);
  } catch {
    // Analytics must never break the tool.
  }
}

function postToWorker(event: StoredEvent): void {
  if (typeof navigator === "undefined") return;
  try {
    const blob = new Blob([JSON.stringify(event)], { type: "application/json" });
    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon("/api/_site/events", blob);
      return;
    }
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
      keepalive: true,
    });
  } catch {
    // The fallback record is best-effort.
  }
}

/** Browsers that send Do Not Track or Global Privacy Control are not counted. */
function trackingRefused(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.globalPrivacyControl === true) return true;
  return nav.doNotTrack === "1";
}

/** Track one event. Fire-and-forget; never throws into the tool's flow. */
export function track(name: string, props: EventPayload["props"] = {}): void {
  if (typeof window === "undefined") return;
  if (trackingRefused()) return;
  const payload: Record<string, unknown> = { ...props };
  if (analyticsMode() === "full") {
    try {
      const signedIn = window.sessionStorage.getItem("shipsite_uid");
      if (signedIn) payload.user_id = signedIn;
    } catch {
      // leave the event anonymous
    }
  }
  pushToAnalytics(name, payload);
  const stored: StoredEvent = {
    name,
    props: props as StoredEvent["props"],
    sid: sessionId(),
    attempt_id: attemptId(),
    page_path: typeof location !== "undefined" ? location.pathname : "/",
    ts: new Date().toISOString(),
  };
  try {
    window.__shipsiteEvents = window.__shipsiteEvents || [];
    window.__shipsiteEvents.push(stored);
  } catch {
    // window write is best-effort
  }
  postToWorker(stored);
}

/** The page_view each entrance counts once. Call from a client component
 *  that mounts once per route. */
export function trackPageView(path: string): void {
  track("page_view", { path, entrance: true });
}
