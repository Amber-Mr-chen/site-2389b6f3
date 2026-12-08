// What Is an Online Memorial? — the plain-English guide. A reading page: the
// definition first, then the elements, the kinds, the etiquette, and the way
// in. Sections render in the approved order.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { ContentSection, Figure } from "./content-parts";
import { PageHead } from "./parts";

export default function WhatIsPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return (
    <main id="main">
      <div className="band">
        <Container>
          <PageHead content={content} config={config} ledeOnly />
          {content.hero ? <Figure image={content.hero} className="hero-figure" /> : null}
        </Container>
      </div>
      {content.sections.map((s) => (
        <ContentSection key={s.id} s={s} />
      ))}
    </main>
  );
}
