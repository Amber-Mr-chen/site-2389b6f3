"use client";

// The site's measurement: the owner's analytics tags from
// lib/site-config.json (analyticsTags). Shipsite keeps that key current from
// the owner's settings, so an id change is a config change, not a code one.
// Production builds only — a preview never loads any vendor script. The
// component renders nothing; each tag is appended to the document head once
// this has mounted, with the vendor's bootstrap written as ordinary code
// (never inline script text).
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

// Typed locally: the vendors' bootstrap queues, without redefining how other
// modules declare these globals.
type VendorWindow = {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

// Resolved at build time: the workflow compiles the production site with
// NEXT_PUBLIC_BUILD_ENV=production, so on a preview or dev build this is a
// constant false and the vendor URLs below are dead code that never ships.
const PRODUCTION_BUILD = process.env.NEXT_PUBLIC_BUILD_ENV === "production";

export function AnalyticsTags() {
  useEffect(() => {
    if (!PRODUCTION_BUILD || typeof document === "undefined") return;

    const tags = (siteConfig.analyticsTags ?? {}) as AnalyticsTags;
    const vendorWindow = window as unknown as VendorWindow;
    const added: HTMLScriptElement[] = [];

    const appendScript = (src: string, attributes: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attributes)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
      added.push(script);
    };

    if (tags.ga4) {
      // Google Analytics 4: the gtag.js queue first, then the loader script.
      vendorWindow.dataLayer = vendorWindow.dataLayer || [];
      vendorWindow.gtag = function gtag() {
        (vendorWindow.dataLayer as unknown[]).push(arguments);
      };
      vendorWindow.gtag("js", new Date());
      vendorWindow.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    if (tags.clarity) {
      // Microsoft Clarity: queue bootstrap, then the tag script.
      vendorWindow.clarity = vendorWindow.clarity || function clarityQueue() {
        const queue = vendorWindow.clarity;
        if (!queue) return;
        (queue.q = queue.q || []).push(arguments);
      };
      appendScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    if (tags.cloudflare) {
      // Cloudflare Web Analytics.
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible?.src) {
      // Plausible: the script's address comes from the config, never written here.
      const attributes: Record<string, string> = {};
      if (tags.plausible.domain) attributes["data-domain"] = tags.plausible.domain;
      appendScript(tags.plausible.src, attributes);
    }

    return () => {
      for (const script of added) script.remove();
    };
  }, []);

  return null;
}
