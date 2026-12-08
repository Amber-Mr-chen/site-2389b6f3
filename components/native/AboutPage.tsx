// About Everlight Memorial — who is behind it and why it exists. Three
// sections, prose forward, one path back to the builder.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container } from "@/components/Layout";
import { ContentSection } from "./content-parts";
import { PageHead } from "./parts";

export default function AboutPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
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
    </main>
  );
}
