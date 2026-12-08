// Memorial Page Examples — what a finished page looks like, in names and
// numbers. The showcase table first, then the walkthrough, then how to start.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { ContentSection } from "./content-parts";
import { FaqSection, PageHead } from "./parts";

export default function ExamplesPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
