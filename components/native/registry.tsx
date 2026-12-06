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
import { ComparePage } from "./ComparePage";
import { GuidePage } from "./GuidePage";
import { MemorialGuidePage } from "./MemorialGuidePage";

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
  "/free-online-memorial-websites/": ComparePage,
  "/how-to-write-an-obituary/": GuidePage,
  "/create-a-memorial-page/": MemorialGuidePage,
  "/funeral-qr-code/": GuidePage,
  "/pricing/": PricingPage,
  "/privacy/": DocPage,
  "/refund-policy/": DocPage,
  "/terms/": DocPage,
};

