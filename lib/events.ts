// The site's client event tracking. Same shape as the platform's /m/ page_view
// script (backend/page-m.mjs): one POST (sendBeacon when available) to
// /api/_site/events with { name, props, sid, attempt_id, page_path, ts }, the
// session id in storage keyed by the page's analytics mode, DNT/GPC respected,
// and a mirror to whatever analytics tags the page carries (dataLayer, gtag,
// plausible, clarity). `path` is sent as well because that is the field the
// event endpoint records. Used by components/Paywall.tsx for the selling
// funnel measurement (paywall_shown, cta_click).

type StoredEvent = {
  name: string;
  props: Record<string, unknown>;
  sid: string | null;
  attempt_id: string;
  page_path: string;
  path: string;
  ts: string;
};

declare global {
  interface Window {
    __shipsiteEvents?: StoredEvent[];
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
    plausible?: (name: string, options?: { props?: Record<string, unknown> }) => void;
    clarity?: (action: string, ...rest: unknown[]) => void;
  }
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
}

function uuid(prefix: string): string {
  if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sessionId(mode: string): string | null {
  try {
    const store = mode === "aggregate" ? window.sessionStorage : window.localStorage;
    let sid = store.getItem("shipsite_sid");
    if (!sid) {
      sid = uuid("s");
      store.setItem("shipsite_sid", sid);
    }
    return sid;
  } catch {
    return null; // storage blocked: the event still goes out, without a session id
  }
}

function mirror(name: string, props: Record<string, unknown>): void {
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...props });
    if (typeof window.gtag === "function") window.gtag("event", name, props);
    if (typeof window.plausible === "function") window.plausible(name, { props });
    if (typeof window.clarity === "function") window.clarity("event", name);
  } catch {
    /* the tags are optional */
  }
}

function privacyDeclined(): boolean {
  try {
    return navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  } catch {
    return false;
  }
}

export function trackEvent(name: string, props: Record<string, unknown> = {}): void {
  if (typeof window === "undefined" || privacyDeclined()) return;
  const path = window.location.pathname;
  const mode = document.documentElement.dataset.analyticsMode || "aggregate";
  const stored: StoredEvent = {
    name,
    props: { path, ...props },
    sid: sessionId(mode),
    attempt_id: uuid("a"),
    page_path: path,
    path,
    ts: new Date().toISOString(),
  };
  mirror(name, stored.props);
  try {
    (window.__shipsiteEvents = window.__shipsiteEvents || []).push(stored);
  } catch {
    /* the queue is a debugging aid */
  }
  try {
    const blob = new Blob([JSON.stringify(stored)], { type: "application/json" });
    if (typeof navigator.sendBeacon === "function") navigator.sendBeacon("/api/_site/events", blob);
    else {
      void fetch("/api/_site/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stored),
        keepalive: true,
      });
    }
  } catch {
    /* a lost event must never break the page */
  }
}

export function trackPageView(props: Record<string, unknown> = {}): void {
  trackEvent("page_view", { entrance: false, ...props });
}
