import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage";
import { DocPage } from "./DocPage";
import { ContactPage } from "./ContactPage";
import { ExamplesPage } from "./ExamplesPage";
import { CandlePage } from "./CandlePage";
import { ObituaryPage } from "./ObituaryPage";
import { PricingPage } from "./PricingPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/about/": DocPage,
  "/contact/": ContactPage,
  "/cookies/": DocPage,
  "/examples/": ExamplesPage,
  "/light-a-virtual-candle/": CandlePage,
  "/online-obituary-writer/": ObituaryPage,
  "/pricing/": PricingPage,
  "/privacy/": DocPage,
  "/refund-policy/": DocPage,
  "/terms/": DocPage,
};

