"use client";

// One tier card's call to action, driven by the selling switch and the
// sign-in and payment readiness (owner-accounts.md, "Sign in, then pay"):
//   - a paid plan's buy control renders from the same readiness as checkout
//     (GET /api/auth/config): while sign_in_ready is false the plan shows as
//     coming soon, with no buy control;
//   - every paid plan's call to action is the site's own checkout route:
//     <a data-shipsite-checkout data-product="<tier id>"
//        href="/api/pay/checkout?plan=<tier id>">;
//   - the free tier keeps "Start free" (its words come from the approved
//     pricing copy's primary CTA, never a literal here).
// The static page renders the buy control optimistically (the initial client
// render must match it); the readiness fetches swap it back to the pill only
// when the owner's sign-in client is not saved or no payment keys are bound.

import { useEffect, useState } from "react";
import { resolveHref } from "@/lib/content";
import { track } from "@/lib/events";
import type { NativeRouteProps } from "./registry";

type TierCtaProps = {
  /** The checkout plan id ("tribute" | "legacy"); "" for the free tier. */
  plan: string;
  /** The selling switch (lib/checkout.ts CHECKOUT_OPEN). */
  checkOpen: boolean;
  /** The buy button's words with today's price (lib/ui-strings.ts). */
  buyLabel: string;
  /** The "coming soon" pill's words, shown while selling is closed. */
  comingSoon: string;
  /** The free tier's "Start free" words (approved copy, content.ctas). */
  startLabel: string;
  startHref: string;
  routes: NativeRouteProps["config"]["routes"];
};

// price_view fires once per page load (the paid funnel), not once per card.
let priceViewSent = false;

export function TierCta({ plan, checkOpen, buyLabel, comingSoon, startLabel, startHref, routes }: TierCtaProps) {
  const [signInReady, setSignInReady] = useState(true);
  const [sellable, setSellable] = useState(true);

  useEffect(() => {
    if (!plan || !checkOpen) return;
    if (!priceViewSent) {
      priceViewSent = true;
      track("price_view", { where: "pricing", tier: plan });
    }
    let gone = false;
    fetch("/api/pay/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { keysBound?: boolean } | null) => {
        // Flip only on a definitive "no keys": a failed or odd answer keeps
        // the buy control, and the checkout route's redirect still guards.
        if (!gone && data && data.keysBound === false) setSellable(false);
      })
      .catch(() => {});
    fetch("/api/auth/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { sign_in_ready?: boolean } | null) => {
        // Flip only on a definitive "not set up": a failed or odd answer
        // keeps the buy control, and the checkout route's redirect still
        // guards the flow.
        if (!gone && data && data.sign_in_ready === false) setSignInReady(false);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [plan, checkOpen]);

  if (!plan) {
    if (!startLabel) return null;
    return (
      <a className="btn btn-secondary tier-buy" href={resolveHref(startHref, routes)}>
        {startLabel}
      </a>
    );
  }
  if (checkOpen && signInReady && sellable) {
    return (
      <a className="btn btn-primary tier-buy" href={`/api/pay/checkout?plan=${plan}`} data-shipsite-checkout data-product={plan} onClick={() => track("checkout", { tier: plan, moment: "pricing" })}>
        {buyLabel}
      </a>
    );
  }
  return <span className="tier-pill">{comingSoon}</span>;
}
