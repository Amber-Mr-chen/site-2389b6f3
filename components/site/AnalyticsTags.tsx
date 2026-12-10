"use client";

// The owner's analytics tags, mounted once in the root layout. Rendered on
// the production build only (NEXT_PUBLIC_BUILD_ENV=production) — a preview
// never loads measurement. Every id comes from lib/site-config.json
// (analyticsTags), which Shipsite keeps current from the owner's settings,
// so an id change needs no code change here. The component renders nothing:
// a useEffect reads the config and appends each vendor's tag to
// document.head, with each vendor's bootstrap written as ordinary code
// below, never as script text. Only the addresses in the vendor list appear
// in this file; a tag loads only when its key is present in the config.

import { useEffect } from "react";

import { isPreviewDeployment, siteConfig } from "@/lib/site-config";
import type { SiteConfig } from "@/lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type DataLayerWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

type ClarityWindow = Window & {
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

function appendScript(src: string, attrs: Record<string, string> = {}): void {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) {
    script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

export default function AnalyticsTags() {
  useEffect(() => {
    if (isPreviewDeployment()) return;

    const tags: AnalyticsTags =
      (siteConfig as SiteConfig & { analyticsTags?: AnalyticsTags }).analyticsTags ?? {};

    // Google Analytics 4: the gtag bootstrap, then the gtag.js loader.
    if (tags.ga4) {
      const w = window as DataLayerWindow;
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () {
        (w.dataLayer as unknown[]).push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Google Tag Manager: the dataLayer gtm.start event, then the container loader.
    if (tags.gtm) {
      const w = window as DataLayerWindow;
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Microsoft Clarity: its bootstrap, then the tag loader.
    if (tags.clarity) {
      const w = window as ClarityWindow;
      w.clarity =
        w.clarity ||
        function (...args: unknown[]) {
          const clarity = w.clarity as ((...args: unknown[]) => void) & { q?: unknown[] };
          clarity.q = clarity.q || [];
          clarity.q.push(args);
        };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Cloudflare Web Analytics: the beacon with its token attribute.
    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible: the script and domain exactly as the config carries them.
    if (tags.plausible?.src) {
      const attrs: Record<string, string> = {};
      if (tags.plausible.domain) {
        attrs["data-domain"] = tags.plausible.domain;
      }
      appendScript(tags.plausible.src, attrs);
    }
  }, []);

  return null;
}
