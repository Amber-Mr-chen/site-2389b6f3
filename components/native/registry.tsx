import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AboutPage from "./AboutPage";
import ContactPage from "./ContactPage";
import LegalPage from "./LegalPage";
import CreateMemorialPage from "./CreateMemorialPage";
import ExamplesPage from "./ExamplesPage";
import FreeSitesPage from "./FreeSitesPage";
import FuneralQrPage from "./FuneralQrPage";
import HowToWritePage from "./HowToWritePage";
import CandlePage from "./CandlePage";
import ExampleGuestPage from "./ExampleGuestPage";
import MemorialExamplesPage from "./MemorialExamplesPage";
import MemorialTemplatesPage from "./MemorialTemplatesPage";
import ObituaryPage from "./ObituaryPage";
import PricingPage from "./PricingPage";
import WhatIsPage from "./WhatIsPage";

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
  "/about/": AboutPage,
  "/contact/": ContactPage,
  "/cookies/": LegalPage,
  "/create-a-memorial-page/": CreateMemorialPage,
  "/examples/": ExamplesPage,
  "/free-online-memorial-websites/": FreeSitesPage,
  "/funeral-qr-code/": FuneralQrPage,
  "/how-to-write-an-obituary/": HowToWritePage,
  "/light-a-virtual-candle/": CandlePage,
  "/m/barney/": ExampleGuestPage,
  "/m/margaret-ellis/": ExampleGuestPage,
  "/m/peter-lawton/": ExampleGuestPage,
  "/memorial-page-examples/": MemorialExamplesPage,
  "/memorial-website-templates/": MemorialTemplatesPage,
  "/online-obituary-writer/": ObituaryPage,
  "/pricing/": PricingPage,
  "/privacy/": LegalPage,
  "/refund-policy/": LegalPage,
  "/refund/": LegalPage,
  "/terms/": LegalPage,
  "/what-is-an-online-memorial/": WhatIsPage,
};

