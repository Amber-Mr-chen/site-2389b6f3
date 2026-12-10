// Memorial Page Examples — the long-tail showcase of the three real example
// memorials. A reading page in the same family as MemorialTemplatesPage:
// what an example shows you first, then the real cases, what every example
// includes, how to borrow from them, and the way in, ending at the FAQ.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { ContentSection } from "./content-parts";
import { FaqSection, PageHead } from "./parts";

export default function MemorialExamplesPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
