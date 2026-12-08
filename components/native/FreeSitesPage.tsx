// Free Online Memorial Websites, Compared — the honest comparison page. The
// table is the page's evidence and sits high; the checklist and the questions
// follow. It ends at the tool.
import type { PageContent, Route, SiteConfig } from "@/lib/content";
import { Container, Section } from "@/components/Layout";
import { ContentSection, RecordTable } from "./content-parts";
import { ClosingSection, FaqSection, PageHead } from "./parts";

export default function FreeSitesPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const tableSection = content.sections.find((s) => s.table);
  const rest = content.sections.filter((s) => s !== tableSection);
  return (
    <main id="main">
      <div className="band">
        <Container>
          <PageHead content={content} config={config} ledeOnly />
        </Container>
      </div>
      {tableSection ? (
        <Section id={tableSection.id} title={tableSection.title} lead={tableSection.body}>
          <RecordTable table={tableSection.table!} />
        </Section>
      ) : null}
      {rest.map((s) => (
        <ContentSection key={s.id} s={s} />
      ))}
      <FaqSection faq={content.faq ?? []} config={config} />
    </main>
  );
}
