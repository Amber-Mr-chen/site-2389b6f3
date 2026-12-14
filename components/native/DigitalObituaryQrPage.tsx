import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { HeroTool } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import FuneralQr from "./tools/FuneralQr";
import { ContentSection } from "./content-parts";
import { FaqSection } from "./parts";

export default function DigitalObituaryQrPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return (
    <main id="main">
      <HeroTool id="digital-obituary-qr" title={content.h1} intro={content.heroText}>
        <FuneralQr id="digital-obituary-qr-tool" t={uiStringsFor(config.language)} />
      </HeroTool>
      {content.sections.map((section) => <ContentSection key={section.id} s={section} />)}
      <FaqSection faq={content.faq ?? []} config={config} />
    </main>
  );
}
