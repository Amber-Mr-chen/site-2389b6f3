import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AboutPage from "./AboutPage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import CreateAMemorialPagePage from "./CreateAMemorialPagePage";
import ExamplesPage from "./ExamplesPage";
import FreeOnlineMemorialWebsitesPage from "./FreeOnlineMemorialWebsitesPage";
import FuneralQrCodePage from "./FuneralQrCodePage";
import HowToWriteAnObituaryPage from "./HowToWriteAnObituaryPage";
import LightAVirtualCandlePage from "./LightAVirtualCandlePage";
import MemorialWebsiteTemplatesPage from "./MemorialWebsiteTemplatesPage";
import OnlineObituaryWriterPage from "./OnlineObituaryWriterPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPolicyPage from "./RefundPolicyPage";
import TermsPage from "./TermsPage";
import WhatIsAnOnlineMemorialPage from "./WhatIsAnOnlineMemorialPage";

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
  "/cookies/": CookiesPage,
  "/create-a-memorial-page/": CreateAMemorialPagePage,
  "/examples/": ExamplesPage,
  "/free-online-memorial-websites/": FreeOnlineMemorialWebsitesPage,
  "/funeral-qr-code/": FuneralQrCodePage,
  "/how-to-write-an-obituary/": HowToWriteAnObituaryPage,
  "/light-a-virtual-candle/": LightAVirtualCandlePage,
  "/memorial-website-templates/": MemorialWebsiteTemplatesPage,
  "/online-obituary-writer/": OnlineObituaryWriterPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund-policy/": RefundPolicyPage,
  "/terms/": TermsPage,
  "/what-is-an-online-memorial/": WhatIsAnOnlineMemorialPage,
};

