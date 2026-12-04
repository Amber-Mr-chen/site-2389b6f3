/* The owner's measurement, the site's own code (no platform script is ever
   stamped on a page). Each vendor in lib/site-config.json → analyticsTags
   loads on production builds only, and only when its key is present, so the
   preview ships no third-party script at all. Rendered once, by the root
   layout: a "use client" component that renders nothing and appends the
   vendor tags from the head in an effect. */
"use client";

import { useEffect } from "react";

import { siteConfig } from "@/lib/site-config";

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;

    const add = (el: HTMLScriptElement) => {
      document.head.appendChild(el);
    };

    if (tags.ga4) {
      const src = document.createElement("script");
      src.src = `https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`;
      src.async = true;
      add(src);
      const inline = document.createElement("script");
      inline.text =
        "window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '" +
        tags.ga4 +
        "');";
      add(inline);
    }
    if (tags.cloudflare) {
      const beacon = document.createElement("script");
      beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
      beacon.defer = true;
      beacon.dataset.cfBeacon = JSON.stringify({ token: tags.cloudflare });
      add(beacon);
    }
    if (tags.clarity) {
      const inline = document.createElement("script");
      inline.text =
        '(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","' +
        tags.clarity +
        '");';
      add(inline);
    }
    if (tags.plausible?.src && tags.plausible?.domain) {
      const plausible = document.createElement("script");
      plausible.src = tags.plausible.src;
      plausible.defer = true;
      plausible.dataset.domain = tags.plausible.domain;
      add(plausible);
    }
  }, []);

  return null;
}
