"use client";

// Production measurement loader: renders nothing, and on the production build
// only appends every analytics tag the owner configured (lib/site-config.json,
// key analyticsTags) to the document head. Vendor bootstraps are ordinary
// code in this effect, never script text. Each script is appended once — a
// re-run of the effect (Strict Mode, re-mount) finds its src already in the
// document and skips it, so tags load without duplicates.
import { useEffect } from "react";
import siteConfig from "@/lib/site-config.json";

type Tags = NonNullable<typeof siteConfig.analyticsTags> & { gtm?: string };
type Queue = ((...args: unknown[]) => void) & { q?: unknown[] };
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Queue; clarity?: Queue };

function load(src: string, initialize: (script: HTMLScriptElement) => void) {
  if (Array.from(document.scripts).some(script => script.src === src)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  initialize(script);
  document.head.appendChild(script);
}

export default function ProductionAnalytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags: Tags = siteConfig.analyticsTags;
    if (!tags) return;
    const w = window as AnalyticsWindow;
    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() { w.dataLayer!.push(arguments); };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`, () => {});
    }
    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`, () => {});
    }
    if (tags.clarity) {
      if (!w.clarity) {
        w.clarity = function clarity() {
          const queue = clarity as Queue;
          queue.q = queue.q || [];
          queue.q.push(arguments);
        };
      }
      load(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`, () => {});
    }
    if (tags.cloudflare) {
      load("https://static.cloudflareinsights.com/beacon.min.js", script => {
        script.setAttribute("data-cf-beacon", JSON.stringify({ token: tags.cloudflare }));
      });
    }
    if (tags.plausible?.domain && tags.plausible.src) {
      try {
        if (new URL(tags.plausible.src).protocol === "https:") {
          load(tags.plausible.src, script => {
            script.setAttribute("data-domain", tags.plausible!.domain);
          });
        }
      } catch {
        // An invalid address contributes no tag.
      }
    }
  }, []);
  return null;
}
