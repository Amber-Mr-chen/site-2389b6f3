// Memorial Website Templates — the layouts-and-how-to-choose guide. A
// reading page in the same family as WhatIsPage: the definition first, then
// the layouts, the checks, the matching, and the way in, ending at the FAQ.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { ContentSection } from "./content-parts";
import { FaqSection, PageHead } from "./parts";

export default function MemorialTemplatesPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return (
    <main id="main">
      <div className="band">
        <Container>
          <PageHead content={content} config={config} ledeOnly />
        </Container>
      </div>
      {content.sections.map((s) => (
        <ContentSection key={s.id} s={s} />
      ))}
      <FaqSection faq={content.faq ?? []} config={config} />
    </main>
  );
}
