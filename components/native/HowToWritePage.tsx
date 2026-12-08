// How to Write an Obituary — the how-to. Steps in order, worked examples,
// then the checklist; the writer tool is linked by name, not carried again.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { ContentSection } from "./content-parts";
import { FaqSection, PageHead } from "./parts";

export default function HowToWritePage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
