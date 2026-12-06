/* The page_view every visit records. lib/events.ts's own comment says to call
   trackPageView from a client component that mounts once per page load: this
   is that component. The root layout renders it once (it draws nothing), so
   every route records its own page_view — home, /pricing/, content pages and
   memorial pages /m/... alike. On mount it fires exactly once per page load
   (the module flag also guards a StrictMode-style double mount); it never
   blocks rendering, and the DNT/GPC refusal stays inside track(). */
"use client";

import { useEffect } from "react";

import { trackPageView } from "@/lib/events";

let countedForThisLoad = false;

export function PageViewTracker() {
  useEffect(() => {
    if (countedForThisLoad) return;
    countedForThisLoad = true;
    trackPageView(window.location.pathname);
  }, []);

  return null;
}
