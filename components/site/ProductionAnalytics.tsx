"use client";

import { useEffect } from "react";
import siteConfig from "@/lib/site-config.json";

type Tags = { ga4?: string; gtm?: string; clarity?: string; cloudflare?: string; plausible?: { src: string; domain: string } };
type Queue = ((...args: unknown[]) => void) & { q?: IArguments[] };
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
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production" || navigator.doNotTrack === "1" ||
        (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
    const tags: Tags | undefined = siteConfig.analyticsTags;
    if (!tags || siteConfig.runtimePrivacy.requiresConsent) return;
    const w = window as AnalyticsWindow;
    if (tags.ga4 || tags.gtm) {
      w.dataLayer ??= [];
      if (!w.gtag) {
        w.gtag = function () { w.dataLayer!.push(arguments); };
        w.gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
      }
    }
    if (tags.ga4) load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`, () => {
      w.gtag!("js", new Date());
      w.gtag!("config", tags.ga4);
    });
    if (tags.gtm) load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`, () => {
      (w.dataLayer ??= []).push({ "gtm.start": Date.now(), event: "gtm.js" });
    });
    if (tags.clarity) load(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`, () => {
      w.clarity ??= function () { (w.clarity!.q ??= []).push(arguments); };
      w.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
    });
    if (tags.cloudflare) load("https://static.cloudflareinsights.com/beacon.min.js", script => {
      script.setAttribute("data-cf-beacon", JSON.stringify({ token: tags.cloudflare }));
    });
    const plausible = tags.plausible;
    if (!plausible?.domain) return;
    try {
      if (new URL(plausible.src).protocol === "https:") load(plausible.src, script => {
        script.setAttribute("data-domain", plausible.domain);
      });
    } catch { /* Invalid optional URL. */ }
  }, []);
  return null;
}
