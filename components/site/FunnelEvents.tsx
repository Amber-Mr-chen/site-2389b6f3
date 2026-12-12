"use client";

// Selling-funnel instrumentation. Reports two client events to the site's own
// event endpoint so the platform funnel is not null:
//   - "paywall_shown": fired when a card carrying data-shipsite-paywall first
//     becomes visible (IntersectionObserver + a MutationObserver for cards
//     that render later, e.g. the result-moment card after publishing).
//   - "cta_click": fired on click of any element carrying data-shipsite-cta,
//     in the capture phase so it beats navigation, via sendBeacon when
//     available.
// Fields follow the funnel contract exactly: {moment, offer_id, variant,
// path} and {moment, offer_id, variant, path, product}. checkout_started is
// recorded server-side in the checkout handler and is refused from the
// client. No visual change, no copy change.

import { useEffect } from "react";

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

const SEEN_KEY = "shipsite-funnel-seen";
const SID_KEY = "shipsite-sid";

type Marks = { moment: string; offer_id: string; variant: string };

function marksOf(el: Element): Marks {
  return {
    moment: el.getAttribute("data-shipsite-moment") || "",
    offer_id: el.getAttribute("data-shipsite-offer") || "",
    variant: el.getAttribute("data-shipsite-variant") || "",
  };
}

function sessionKey(key: string): boolean {
  // True when this funnel step was already reported this session.
  try {
    const raw = sessionStorage.getItem(SEEN_KEY);
    const seen: string[] = raw ? JSON.parse(raw) : [];
    if (seen.indexOf(key) !== -1) return true;
    seen.push(key);
    sessionStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-200)));
    return false;
  } catch {
    return false;
  }
}

function send(name: string, props: Record<string, string>) {
  try {
    window.clarity?.("event", name);
    window.clarity?.("set", "funnel_step", name);
  } catch {
    /* a vendor failure must not prevent the site's own event report */
  }
  try {
    let sid = "";
    try {
      sid = sessionStorage.getItem(SID_KEY) || "";
      if (!sid) {
        sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
        sessionStorage.setItem(SID_KEY, sid);
      }
    } catch {
      /* sessionless: the endpoint falls back to the visitor key */
    }
    const body = JSON.stringify({ name, path: window.location.pathname, props, sid });
    if (typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/_site/events", blob)) return;
    }
    fetch("/api/_site/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* never let measurement break the page */
  }
}

export default function FunnelEvents() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          const m = marksOf(entry.target);
          const key = `paywall_shown:${m.moment}:${m.offer_id}:${m.variant}:${window.location.pathname}`;
          if (sessionKey(key)) continue;
          send("paywall_shown", { ...m, path: window.location.pathname });
        }
      },
      { threshold: 0.25 }
    );

    const scan = (node: Node) => {
      if (node.nodeType !== 1) return;
      const el = node as Element;
      if (el.hasAttribute("data-shipsite-paywall")) io.observe(el);
      el.querySelectorAll?.("[data-shipsite-paywall]").forEach((child) => io.observe(child));
    };
    scan(document.body);
    const mo = new MutationObserver((mutations) => {
      for (const mu of mutations) mu.addedNodes.forEach(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const el = target?.closest?.("[data-shipsite-cta]");
      if (!el) return;
      const m = marksOf(el);
      send("cta_click", {
        ...m,
        path: window.location.pathname,
        product: el.getAttribute("data-product") || "",
      });
    };
    document.addEventListener("click", onClick, true);

    return () => {
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
